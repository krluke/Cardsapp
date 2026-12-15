import json
import os
from unittest.mock import patch
from django.test import TransactionTestCase, Client
from django.db import connection
from django.conf import settings
from django.utils import timezone

from api.csrf import csrf_protector
from api.jwt_utils import generate_jwt_token


class FullFlowTest(TransactionTestCase):
    def setUp(self):
        self.client = Client()
        self.email = "fullflow@example.com"
        self.username = "fullflow"
        with connection.cursor() as c:
            c.execute(
                "INSERT INTO users (email, username, clerk_user_id) VALUES (%s, %s, %s)",
                (self.email, self.username, "clerk_test_123"),
            )
            c.execute(
                "INSERT INTO folders (user_email, title, visibility) VALUES (%s, %s, %s)",
                (self.email, "My Test Folder", "private"),
            )
            self.folder_id = c.lastrowid
        self.jwt_token = generate_jwt_token(self.email, self.email)
        self.csrf_token = csrf_protector.generate_token(self.email)
        self.auth_headers = {
            "HTTP_AUTHORIZATION": f"Bearer {self.jwt_token}",
            "HTTP_X_CSRF_TOKEN": self.csrf_token,
        }

    def test_full_api_flow(self):
        # -----------------------------------------------------------------
        # 1) Protected endpoint requires auth
        # -----------------------------------------------------------------
        unauth_resp = self.client.get("/api/folders?tab=my-folders")
        self.assertEqual(unauth_resp.status_code, 401)

        # Health endpoint used by the deployment pipeline
        health_resp = self.client.get("/api/health")
        self.assertEqual(health_resp.status_code, 200)
        self.assertEqual(health_resp.json()["status"], "ok")

        # -----------------------------------------------------------------
        # 2) Folder CRUD – create a second folder via API, list, update, delete
        # -----------------------------------------------------------------
        create_folder_resp = self.client.post(
            "/api/folders/create",
            json.dumps({"title": "Second Folder"}),
            content_type="application/json",
            **self.auth_headers,
        )
        self.assertEqual(create_folder_resp.status_code, 200)
        second_folder_id = create_folder_resp.json()["folderId"]

        # List my folders – should contain both
        list_resp = self.client.get(
            "/api/folders?tab=my-folders",
            **self.auth_headers,
        )
        self.assertEqual(list_resp.status_code, 200)
        folders = list_resp.json()["folders"]
        self.assertTrue(any(f["id"] == self.folder_id for f in folders))
        self.assertTrue(any(f["id"] == second_folder_id for f in folders))

        # Update second folder – change title and make it public
        update_resp = self.client.post(
            "/api/folders/update",
            json.dumps(
                {
                    "folderId": second_folder_id,
                    "title": "Renamed Folder",
                    "visibility": "public",
                }
            ),
            content_type="application/json",
            **self.auth_headers,
        )
        self.assertEqual(update_resp.status_code, 200)

        # Delete the original test folder
        delete_resp = self.client.post(
            "/api/folders/delete",
            json.dumps({"folderId": self.folder_id}),
            content_type="application/json",
            **self.auth_headers,
        )
        self.assertEqual(delete_resp.status_code, 200)

        # -----------------------------------------------------------------
        # 3) Card operations – save, load, edit, delete
        # -----------------------------------------------------------------
        cards_payload = [
            {
                "front": "<p>Front 1</p>",
                "back": "<p>Back 1</p>",
                "frontBg": "",
                "backBg": "",
            },
            {
                "front": "<p>Front 2</p>",
                "back": "<p>Back 2</p>",
                "frontBg": "#fff",
                "backBg": "#eee",
            },
        ]
        save_resp = self.client.post(
            "/api/cards/save",
            json.dumps(
                {
                    "folderId": second_folder_id,
                    "cards": cards_payload,
                }
            ),
            content_type="application/json",
            **self.auth_headers,
        )
        self.assertEqual(save_resp.status_code, 200)

        load_resp = self.client.get(
            f"/api/cards/load-auth/{second_folder_id}",
            **self.auth_headers,
        )
        self.assertEqual(load_resp.status_code, 200)
        loaded_cards = load_resp.json()
        self.assertEqual(len(loaded_cards), 2)
        self.assertIn("Front 1", loaded_cards[0]["front"])

        # Re-saving must keep card IDs and SRS progress (autosave regression)
        reviewed_id = loaded_cards[0]["id"]
        with connection.cursor() as c:
            c.execute(
                "UPDATE cards SET srs_interval = %s, srs_ease = %s, "
                "srs_next_review = %s WHERE id = %s",
                (6, 2.7, timezone.now(), reviewed_id),
            )

        resave_resp = self.client.post(
            "/api/cards/save",
            json.dumps(
                {
                    "folderId": second_folder_id,
                    "cards": [
                        {
                            "id": card["id"],
                            "front": card["front"],
                            "back": card["back"],
                            "frontBg": card["frontBg"],
                            "backBg": card["backBg"],
                        }
                        for card in loaded_cards
                    ],
                }
            ),
            content_type="application/json",
            **self.auth_headers,
        )
        self.assertEqual(resave_resp.status_code, 200)
        self.assertEqual(
            [card["id"] for card in resave_resp.json()["cards"]],
            [card["id"] for card in loaded_cards],
        )

        with connection.cursor() as c:
            c.execute(
                "SELECT srs_interval, srs_ease FROM cards WHERE id = %s",
                (reviewed_id,),
            )
            interval, ease = c.fetchone()
        self.assertEqual(interval, 6)
        self.assertAlmostEqual(ease, 2.7, places=2)

        # Delete first card (by ID)
        card_id_to_delete = loaded_cards[0]["id"]
        del_resp = self.client.post(
            "/api/cards/delete",
            json.dumps({"cardId": card_id_to_delete}),
            content_type="application/json",
            **self.auth_headers,
        )
        self.assertEqual(del_resp.status_code, 200)
        load_again = self.client.get(
            f"/api/cards/load-auth/{second_folder_id}",
            **self.auth_headers,
        )
        self.assertEqual(len(load_again.json()), 1)

        # -----------------------------------------------------------------
        # 4) Toggle actions – like and favorite the folder
        # -----------------------------------------------------------------
        toggle_like = self.client.post(
            "/api/folders/toggle-action",
            json.dumps(
                {
                    "folderId": second_folder_id,
                    "action": "like",
                }
            ),
            content_type="application/json",
            **self.auth_headers,
        )
        self.assertEqual(toggle_like.status_code, 200)
        with connection.cursor() as c:
            c.execute("SELECT likes FROM folders WHERE id = %s", (second_folder_id,))
            self.assertEqual(c.fetchone()[0], 1)
        # Toggle again should remove the like
        toggle_like2 = self.client.post(
            "/api/folders/toggle-action",
            json.dumps(
                {
                    "folderId": second_folder_id,
                    "action": "like",
                }
            ),
            content_type="application/json",
            **self.auth_headers,
        )
        self.assertEqual(toggle_like2.status_code, 200)

        # Favorite toggle
        fav_resp = self.client.post(
            "/api/folders/toggle-action",
            json.dumps(
                {
                    "folderId": second_folder_id,
                    "action": "favorite",
                }
            ),
            content_type="application/json",
            **self.auth_headers,
        )
        self.assertEqual(fav_resp.status_code, 200)

        # -----------------------------------------------------------------
        # 5) User stats
        # -----------------------------------------------------------------
        stats_resp = self.client.get(
            "/api/user/stats",
            **self.auth_headers,
        )
        self.assertEqual(stats_resp.status_code, 200)
        stats = stats_resp.json()
        self.assertEqual(stats["email"], self.email)

        # -----------------------------------------------------------------
        # 6) Deleting a folder removes its cards, likes and favorites
        # -----------------------------------------------------------------
        delete_folder_resp = self.client.post(
            "/api/folders/delete",
            json.dumps({"folderId": second_folder_id}),
            content_type="application/json",
            **self.auth_headers,
        )
        self.assertEqual(delete_folder_resp.status_code, 200)

        with connection.cursor() as c:
            for table in ("cards", "folder_likes", "folder_favorites"):
                c.execute(
                    f"SELECT COUNT(*) FROM {table} WHERE folder_id = %s",
                    (second_folder_id,),
                )
                self.assertEqual(c.fetchone()[0], 0, table)

    def test_public_owner_display_uses_username_or_anonymous(self):
        with connection.cursor() as c:
            c.execute(
                "UPDATE folders SET visibility = 'public' WHERE id = %s",
                (self.folder_id,),
            )
            c.execute(
                "INSERT INTO cards (order_index, front_content, back_content, front_bg, back_bg, folder_id, tags) "
                "VALUES (0, '<p>Front</p>', '<p>Back</p>', '', '', %s, '')",
                (self.folder_id,),
            )

        folders_resp = self.client.get(
            "/api/folders?tab=global-folders",
            **self.auth_headers,
        )
        folder = next(f for f in folders_resp.json()["folders"] if f["id"] == self.folder_id)
        self.assertEqual(folder["username"], self.username)
        self.assertEqual(folder["is_owner"], 1)

        cards_resp = self.client.get("/api/cards/public")
        card = next(c for c in cards_resp.json()["cards"] if c["folder_id"] == self.folder_id)
        self.assertEqual(card["folder_owner"], self.username)

        # Missing username must display as Anonymous (never the email).
        with connection.cursor() as c:
            c.execute("UPDATE users SET username = NULL WHERE email = %s", (self.email,))

        folders_resp = self.client.get("/api/folders?tab=global-folders")
        folder = next(f for f in folders_resp.json()["folders"] if f["id"] == self.folder_id)
        self.assertEqual(folder["username"], "Anonymous")
        self.assertEqual(folder["is_owner"], 0)

        cards_resp = self.client.get("/api/cards/public")
        card = next(c for c in cards_resp.json()["cards"] if c["folder_id"] == self.folder_id)
        self.assertEqual(card["folder_owner"], "Anonymous")

    def test_clerk_auth_uses_clerk_username_not_account_name(self):
        clerk_user = {
            "email_addresses": [
                {"id": "email_1", "email_address": self.email}
            ],
            "primary_email_address_id": "email_1",
            "first_name": "Real",
            "last_name": "Name",
            "username": "clerk_handle",
        }

        with patch.dict(os.environ, {"CLERK_SECRET_KEY": "sk_test"}), patch(
            "jwt.PyJWKClient"
        ) as jwk_cls, patch("jwt.decode") as decode, patch("requests.get") as req_get:
            jwk_cls.return_value.get_signing_key_from_jwt.return_value.key = "public-key"
            decode.return_value = {"sub": "clerk_test_123"}
            req_get.return_value.raise_for_status.return_value = None
            req_get.return_value.json.return_value = clerk_user

            resp = self.client.post(
                "/api/clerk-auth",
                json.dumps({"clerk_token": "token"}),
                content_type="application/json",
            )
            self.assertEqual(resp.status_code, 200)
            self.assertEqual(resp.json()["username"], "clerk_handle")

            with connection.cursor() as c:
                c.execute("SELECT username FROM users WHERE email = %s", (self.email,))
                self.assertEqual(c.fetchone()[0], "clerk_handle")

            clerk_user["username"] = None
            resp = self.client.post(
                "/api/clerk-auth",
                json.dumps({"clerk_token": "token"}),
                content_type="application/json",
            )
            self.assertEqual(resp.status_code, 200)
            self.assertEqual(resp.json()["username"], "Anonymous")

            with connection.cursor() as c:
                c.execute("SELECT username FROM users WHERE email = %s", (self.email,))
                self.assertIsNone(c.fetchone()[0])
