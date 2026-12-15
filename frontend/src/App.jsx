import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useSearchParams, Link } from 'react-router-dom'
import { X, Folder, FolderOpen, FolderPlus, LayoutGrid, Palette, Globe, User, Settings, Trash2, ChevronLeft, ChevronRight, BookOpen, Plus, Bookmark, Heart, Check } from 'lucide-react'
import { ClerkProvider, useAuth, useClerk } from '@clerk/clerk-react'

import AccountPage from './pages/AccountPage'
import EditorPage from './pages/EditorPage'
import ViewerPage from './pages/ViewerPage'
import StudyPage from './pages/study/StudyPage'
import LandingPage from './pages/LandingPage'
import { AddToFolderModal } from './components/AddToFolderModal'
import { AccountInfo } from './components/AccountInfo'
import { CardPreview } from './components/CardPreview'
import { useModal, Modal } from './components/Modal'
import LoadingSpinner from './components/LoadingSpinner'
import { apiFetch, API_BASE, ApiError } from './lib/api'
import './App.css'

const CLERK_THEMES = {
  light: {
    bgCanvas: '#F4F0EB', bgSurface: '#FFFFFF', bgSurfaceHover: '#FAF8F5',
    textMain: '#3D3935', textMuted: '#8A847C', borderColor: '#E2DCD0',
    accentColor: '#D97757', accentHover: '#C06040', accentLight: 'rgba(217,119,87,0.1)',
    dangerColor: '#E05252', dangerHover: '#C93E3E',
    shadowMd: '0 8px 24px rgba(61,57,53,0.08)',
  },
  dark: {
    bgCanvas: '#1E1B18', bgSurface: '#2D2A26', bgSurfaceHover: '#383430',
    textMain: '#EAE6DF', textMuted: '#9E9891', borderColor: '#4A453F',
    accentColor: '#D97757', accentHover: '#C06040', accentLight: 'rgba(217,119,87,0.15)',
    dangerColor: '#E05252', dangerHover: '#C93E3E',
    shadowMd: '0 8px 24px rgba(0,0,0,0.3)',
  },
  blue: {
    bgCanvas: '#0D1B3E', bgSurface: '#223768', bgSurfaceHover: '#324063',
    textMain: '#c7cbdd', textMuted: '#b1b8c9', borderColor: '#65779c',
    accentColor: '#D94F6E', accentHover: '#BF3A58', accentLight: 'rgba(217,79,110,0.15)',
    dangerColor: '#E05252', dangerHover: '#C93E3E',
    shadowMd: '0 8px 24px rgba(0,0,0,0.3)',
  },
  sakura: {
    bgCanvas: '#FFF5F6', bgSurface: '#FFFFFF', bgSurfaceHover: '#FFF0F2',
    textMain: '#4A3B3F', textMuted: '#8A7579', borderColor: '#F0D5D8',
    accentColor: '#D4727A', accentHover: '#B85C64', accentLight: 'rgba(212,114,122,0.1)',
    dangerColor: '#E05252', dangerHover: '#C93E3E',
    shadowMd: '0 8px 24px rgba(74,59,63,0.08)',
  },
  forest: {
    bgCanvas: '#F4F1EB', bgSurface: '#FFFFFF', bgSurfaceHover: '#F0EDE6',
    textMain: '#2D3A2E', textMuted: '#6E7D6F', borderColor: '#D5DFD0',
    accentColor: '#2D6A4F', accentHover: '#1B4332', accentLight: 'rgba(45,106,79,0.1)',
    dangerColor: '#E05252', dangerHover: '#C93E3E',
    shadowMd: '0 8px 24px rgba(45,58,46,0.08)',
  },
  autumn: {
    bgCanvas: '#FBF5EE', bgSurface: '#FFFFFF', bgSurfaceHover: '#F7EDE0',
    textMain: '#3D3225', textMuted: '#8A7A65', borderColor: '#E8DBC5',
    accentColor: '#B45309', accentHover: '#92400E', accentLight: 'rgba(180,83,9,0.1)',
    dangerColor: '#E05252', dangerHover: '#C93E3E',
    shadowMd: '0 8px 24px rgba(61,50,37,0.08)',
  },
  nord: {
    bgCanvas: '#F0F3F8', bgSurface: '#FFFFFF', bgSurfaceHover: '#E8ECF4',
    textMain: '#3B4252', textMuted: '#7B8394', borderColor: '#D8DEE9',
    accentColor: '#5E81AC', accentHover: '#4C6B91', accentLight: 'rgba(94,129,172,0.1)',
    dangerColor: '#E05252', dangerHover: '#C93E3E',
    shadowMd: '0 8px 24px rgba(59,66,82,0.08)',
  },
  lavender: {
    bgCanvas: '#F6F3FB', bgSurface: '#FFFFFF', bgSurfaceHover: '#F0EBFA',
    textMain: '#3B3450', textMuted: '#7E7599', borderColor: '#DDD6F3',
    accentColor: '#7C3AED', accentHover: '#6D28D9', accentLight: 'rgba(124,58,237,0.1)',
    dangerColor: '#E05252', dangerHover: '#C93E3E',
    shadowMd: '0 8px 24px rgba(59,52,80,0.08)',
  },
  matcha: {
    bgCanvas: '#F2EFE6', bgSurface: '#FFFFFF', bgSurfaceHover: '#EDE9DE',
    textMain: '#3D3D2E', textMuted: '#7A7A66', borderColor: '#D8D5C4',
    accentColor: '#7C8B6A', accentHover: '#5F6D4F', accentLight: 'rgba(124,139,106,0.1)',
    dangerColor: '#E05252', dangerHover: '#C93E3E',
    shadowMd: '0 8px 24px rgba(61,61,46,0.08)',
  },
  sunset: {
    bgCanvas: '#FFF7ED', bgSurface: '#FFFFFF', bgSurfaceHover: '#FFF0DB',
    textMain: '#3D2E1E', textMuted: '#8A7A65', borderColor: '#F0DCC5',
    accentColor: '#E8722A', accentHover: '#C25A16', accentLight: 'rgba(232,114,42,0.1)',
    dangerColor: '#E05252', dangerHover: '#C93E3E',
    shadowMd: '0 8px 24px rgba(61,46,30,0.08)',
  },
  monochrome: {
    bgCanvas: '#F5F5F5', bgSurface: '#FFFFFF', bgSurfaceHover: '#EDEDED',
    textMain: '#1A1A1A', textMuted: '#6B6B6B', borderColor: '#D4D4D4',
    accentColor: '#6B7280', accentHover: '#4B5563', accentLight: 'rgba(107,114,128,0.1)',
    dangerColor: '#E05252', dangerHover: '#C93E3E',
    shadowMd: '0 8px 24px rgba(26,26,26,0.08)',
  },
  ocean: {
    bgCanvas: '#0A1929', bgSurface: '#132F4C', bgSurfaceHover: '#1A3A5C',
    textMain: '#C9D8EC', textMuted: '#8BA3C4', borderColor: '#2E4A6B',
    accentColor: '#06B6D4', accentHover: '#0891B2', accentLight: 'rgba(6,182,212,0.15)',
    dangerColor: '#E05252', dangerHover: '#C93E3E',
    shadowMd: '0 8px 24px rgba(0,0,0,0.3)',
  },
  cyberpunk: {
    bgCanvas: '#0D0D1A', bgSurface: '#1A1A2E', bgSurfaceHover: '#252540',
    textMain: '#E0E0FF', textMuted: '#9898CC', borderColor: '#3A3A5C',
    accentColor: '#FF00FF', accentHover: '#CC00CC', accentLight: 'rgba(255,0,255,0.15)',
    dangerColor: '#FF4444', dangerHover: '#CC3333',
    shadowMd: '0 8px 24px rgba(0,0,0,0.4)',
  },
  'wabi-sabi': {
    bgCanvas: '#E8E2D8', bgSurface: '#DFD8CB', bgSurfaceHover: '#D5CEBF',
    textMain: '#3E3830', textMuted: '#7D756A', borderColor: '#C8C0B2',
    accentColor: '#A8966A', accentHover: '#8E7D56', accentLight: 'rgba(168,150,106,0.12)',
    dangerColor: '#B85C5C', dangerHover: '#A04848',
    shadowMd: '0 8px 24px rgba(62,56,48,0.1)',
  },
  eclipse: {
    bgCanvas: '#2A1520', bgSurface: '#3D2232', bgSurfaceHover: '#4D2E40',
    textMain: '#F0D5DA', textMuted: '#B08890', borderColor: '#5A3348',
    accentColor: '#D4727A', accentHover: '#B85C64', accentLight: 'rgba(212,114,122,0.15)',
    dangerColor: '#E05252', dangerHover: '#C93E3E',
    shadowMd: '0 8px 24px rgba(0,0,0,0.35)',
  },
  midnight: {
    bgCanvas: '#0D1A12', bgSurface: '#162B1E', bgSurfaceHover: '#1E3A28',
    textMain: '#C5D8C0', textMuted: '#7FA878', borderColor: '#2E4A38',
    accentColor: '#40916C', accentHover: '#2D6A4F', accentLight: 'rgba(64,145,108,0.15)',
    dangerColor: '#E05252', dangerHover: '#C93E3E',
    shadowMd: '0 8px 24px rgba(0,0,0,0.35)',
  },
  shadow: {
    bgCanvas: '#1A1208', bgSurface: '#2C2010', bgSurfaceHover: '#3A2C18',
    textMain: '#E8D5BC', textMuted: '#A89070', borderColor: '#4A3A28',
    accentColor: '#D97706', accentHover: '#B45309', accentLight: 'rgba(217,119,6,0.15)',
    dangerColor: '#E05252', dangerHover: '#C93E3E',
    shadowMd: '0 8px 24px rgba(0,0,0,0.35)',
  },
  polar: {
    bgCanvas: '#181D28', bgSurface: '#222A3A', bgSurfaceHover: '#2A3448',
    textMain: '#C8D0E0', textMuted: '#8898B0', borderColor: '#3A4458',
    accentColor: '#81A1C1', accentHover: '#5E81AC', accentLight: 'rgba(129,161,193,0.15)',
    dangerColor: '#E05252', dangerHover: '#C93E3E',
    shadowMd: '0 8px 24px rgba(0,0,0,0.35)',
  },
  amethyst: {
    bgCanvas: '#1A1228', bgSurface: '#261E3A', bgSurfaceHover: '#302848',
    textMain: '#D8CCF0', textMuted: '#9888C0', borderColor: '#3E3458',
    accentColor: '#A78BFA', accentHover: '#7C3AED', accentLight: 'rgba(167,139,250,0.15)',
    dangerColor: '#E05252', dangerHover: '#C93E3E',
    shadowMd: '0 8px 24px rgba(0,0,0,0.35)',
  },
  moss: {
    bgCanvas: '#161610', bgSurface: '#222218', bgSurfaceHover: '#2C2C22',
    textMain: '#D0D0B8', textMuted: '#908870', borderColor: '#3A3A2E',
    accentColor: '#8FA87C', accentHover: '#7C8B6A', accentLight: 'rgba(143,168,124,0.15)',
    dangerColor: '#E05252', dangerHover: '#C93E3E',
    shadowMd: '0 8px 24px rgba(0,0,0,0.35)',
  },
}

const FONT_FAMILY = '"Helvetica Neue", Arial, "Hiragino Kaku Gothic ProN", "Hiragino Sans", Meiryo, sans-serif'

const THEME_KEYS = [
  'light', 'dark', 'blue', 'sakura', 'forest', 'autumn', 'nord', 'lavender',
  'matcha', 'sunset', 'monochrome', 'ocean', 'cyberpunk', 'wabi-sabi',
  'eclipse', 'midnight', 'shadow', 'polar', 'amethyst', 'moss',
]

const FOLDER_TABS = ['my-folders', 'global-folders']
const CARD_TABS = ['global-cards']
const UTILITY_TABS = ['theme', 'account']
const ALL_TABS = [...FOLDER_TABS, ...CARD_TABS, ...UTILITY_TABS]

const THEME_LABELS = {
  light: 'theme_sand',
  dark: 'theme_dark',
  blue: 'theme_blue',
  sakura: 'theme_sakura',
  forest: 'theme_forest',
  autumn: 'theme_autumn',
  nord: 'theme_nord',
  lavender: 'theme_lavender',
  matcha: 'theme_matcha',
  sunset: 'theme_sunset',
  monochrome: 'theme_monochrome',
  ocean: 'theme_ocean',
  cyberpunk: 'theme_cyberpunk',
  'wabi-sabi': 'theme_wabi_sabi',
  eclipse: 'theme_eclipse',
  midnight: 'theme_midnight',
  shadow: 'theme_shadow',
  polar: 'theme_polar',
  amethyst: 'theme_amethyst',
  moss: 'theme_moss',
}

const THEME_SWATCHES = {
  light: ['#F4F0EB', '#D97757', '#E05252'],
  dark: ['#1E1B18', '#D97757', '#383430'],
  blue: ['#1B3A6B', '#3B8BEB', '#D94F6E'],
  sakura: ['#FFF5F6', '#D4727A', '#FFF0F2'],
  forest: ['#F4F1EB', '#2D6A4F', '#D5DFD0'],
  autumn: ['#FBF5EE', '#B45309', '#E8DBC5'],
  nord: ['#F0F3F8', '#5E81AC', '#D8DEE9'],
  lavender: ['#F6F3FB', '#7C3AED', '#DDD6F3'],
  matcha: ['#F2EFE6', '#7C8B6A', '#D8D5C4'],
  sunset: ['#FFF7ED', '#E8722A', '#F0DCC5'],
  monochrome: ['#F5F5F5', '#6B7280', '#D4D4D4'],
  ocean: ['#0A1929', '#06B6D4', '#132F4C'],
  cyberpunk: ['#0D0D1A', '#FF00FF', '#1A1A2E'],
  'wabi-sabi': ['#E8E2D8', '#A8966A', '#D5CEBF'],
  eclipse: ['#2A1520', '#D4727A', '#3D2232'],
  midnight: ['#0D1A12', '#40916C', '#162B1E'],
  shadow: ['#1A1208', '#D97706', '#2C2010'],
  polar: ['#181D28', '#81A1C1', '#222A3A'],
  amethyst: ['#1A1228', '#A78BFA', '#261E3A'],
  moss: ['#161610', '#8FA87C', '#222218'],
}

function buildClerkAppearance(theme) {
  const c = CLERK_THEMES[theme] || CLERK_THEMES.light
  return {
    variables: {
      colorPrimary: c.accentColor,
      colorPrimaryHover: c.accentHover,
      colorPrimaryActive: c.accentHover,
      colorPrimaryOnBackground: c.accentColor,
      colorBackground: c.bgSurface,
      colorBackgroundHover: c.bgSurfaceHover,
      colorInputBackground: c.bgSurface,
      colorInputText: c.textMain,
      colorText: c.textMain,
      colorTextSecondary: c.textMuted,
      colorTextOnPrimary: '#FFFFFF',
      colorBorder: c.borderColor,
      colorDanger: c.dangerColor,
      colorDangerHover: c.dangerHover,
      colorSuccess: '#10b981',
      borderRadius: '12px',
      borderRadiussm: '6px',
      borderRadiuslg: '24px',
      fontFamily: FONT_FAMILY,
      fontSize: '14px',
    },
    elements: {
      card: {
        boxShadow: c.shadowMd,
        border: `1px solid ${c.borderColor}`,
      },
      modalBackdrop: {
        backgroundColor: 'rgba(0,0,0,0.6)',
      },
      modalContent: {
        boxShadow: '0 16px 40px rgba(0,0,0,0.2)',
      },
      rootBox: {
        boxShadow: c.shadowMd,
      },
      formButtonPrimary: {
        backgroundColor: c.accentColor,
        color: '#FFFFFF',
        borderRadius: '12px',
        fontSize: '14px',
        fontWeight: '600',
        transition: 'background-color 0.2s',
        '&:hover': {
          backgroundColor: c.accentHover,
        },
        '&:active': {
          backgroundColor: c.accentHover,
        },
      },
      formButtonSecondary: {
        backgroundColor: c.bgSurfaceHover,
        color: c.textMain,
        borderRadius: '12px',
        border: `1px solid ${c.borderColor}`,
        fontSize: '14px',
        fontWeight: '500',
        transition: 'background-color 0.2s',
        '&:hover': {
          backgroundColor: c.borderColor,
        },
      },
      formFieldInput: {
        backgroundColor: c.bgSurface,
        color: c.textMain,
        borderRadius: '6px',
        border: `1px solid ${c.borderColor}`,
        fontSize: '14px',
        transition: 'border-color 0.2s, box-shadow 0.2s',
        '&:focus': {
          borderColor: c.accentColor,
          boxShadow: `0 0 0 3px ${c.accentLight}`,
        },
      },
      formFieldLabel: {
        color: c.textMain,
        fontSize: '13px',
        fontWeight: '600',
      },
      formFieldHintText: {
        color: c.textMuted,
        fontSize: '12px',
      },
      formHeaderTitle: {
        color: c.textMain,
        fontSize: '20px',
        fontWeight: '700',
      },
      formHeaderSubtitle: {
        color: c.textMuted,
        fontSize: '14px',
      },
      socialButtonsBlockButton: {
        backgroundColor: c.bgSurfaceHover,
        color: c.textMain,
        borderRadius: '12px',
        border: `1px solid ${c.borderColor}`,
        fontSize: '14px',
        fontWeight: '500',
        transition: 'background-color 0.2s',
        '&:hover': {
          backgroundColor: c.borderColor,
        },
      },
      socialButtonsBlockButtonText: {
        color: c.textMain,
      },
      dividerLine: {
        backgroundColor: c.borderColor,
      },
      dividerText: {
        color: c.textMuted,
        fontSize: '13px',
      },
      alertText: {
        fontSize: '13px',
      },
      navbar: {
        backgroundColor: c.bgSurface,
        borderBottom: `1px solid ${c.borderColor}`,
      },
      navbarButton: {
        color: c.textMuted,
        '&:hover': {
          color: c.textMain,
        },
      },
      userButtonAvatarBox: {
        border: `2px solid ${c.accentColor}`,
      },
      userButtonPopoverCard: {
        boxShadow: c.shadowMd,
        border: `1px solid ${c.borderColor}`,
      },
      userProfileCard: {
        border: `1px solid ${c.borderColor}`,
        boxShadow: c.shadowMd,
      },
      pages: {
        theme: {
          backgroundColor: c.bgCanvas,
        },
      },
    },
  }
}

function t(key) {
  const lang = localStorage.getItem('app-lang') || 'ja'
  const translations = {
    ja: {
      btn_create_folder: "新規作成",
    theme_sand: "サンド＆クリーム",
    theme_dark: "ダークモード",
    theme_blue: "青",
    theme_sakura: "桜",
    theme_forest: "森",
    theme_autumn: "秋",
    theme_nord: "ノード",
    theme_lavender: "ラベンダー",
    theme_matcha: "抹茶",
    theme_sunset: "夕焼け",
    theme_monochrome: "モノクローム",
    theme_ocean: "オーシャン",
    theme_cyberpunk: "サイバーパンク",
    theme_wabi_sabi: "侘寂",
    theme_eclipse: "エクリプス",
    theme_midnight: "ミッドナイト",
    theme_shadow: "シャドウ",
    theme_polar: "ポーラー",
    theme_amethyst: "アメジスト",
    theme_moss: "モス",
      badge_private: "非公開",
      badge_public: "公開中",
      open_folder: "開く",
      close_folder_tab: "フォルダタブを閉じる",
      close_study_tab: "学習タブを閉じる",
      study_label: "学習",
      theme_label: "テーマ",
      account_label: "アカウント",
      settings_label: "設定",
      theme_panel_title: "テーマ",
      theme_panel_desc: "配色テーマを切り替えて、ウィンドウ全体の見た目を変えられます。",
      theme_active_badge: "適用中",
      account_panel_title: "アカウント",
      account_panel_desc: "アカウント情報とサインイン状態を確認できます。",
      language_panel_title: "言語",
      language_panel_desc: "表示言語を切り替えられます。",
      tab_my_folders: "マイドライブ",
      tab_global_folders: "公開フォルダ",
      search_placeholder: "フォルダーを検索...",
      guest_message: "ログインするとフォルダを作成できます。",
      guest_login_btn: "ログインする",
      folder_settings_title: "フォルダ設定",
      label_folder_name: "フォルダ名",
      placeholder_folder_name: "フォルダ名",
      label_visibility: "公開設定",
      visibility_private: "プライベート (自分のみ)",
      visibility_public: "パブリック (全体公開)",
      visibility_shared: "特定の人のみ (準備中)",
      btn_save: "保存",
      btn_delete: "削除",
      error_folder_exists: "同じ名前のフォルダが既に存在します",
      error_create_folder: "フォルダの作成中にエラーが発生しました",
      error_save: "保存中にエラーが発生しました",
      error_delete: "削除中にエラーが発生しました",
      confirm_delete_folder: "このフォルダを削除してもよろしいですか？",
      success_import: "インポートが完了しました！",
      error_import: "無効なファイル形式です",
      success_export: "エクスポートが完了しました",
      error_export: "エクスポートに失敗しました",
      like_tooltip: "いいね",
  unlike_tooltip: "いいね解除",
  no_public_folders: "公開されているフォルダはありません",
  loading_folders: "フォルダを読み込み中...",
      login_title: "ログイン",
      placeholder_login_id: "メール または ユーザー名",
      placeholder_password: "パスワード",
      btn_login: "ログイン",
      switch_to_signup_text: "アカウントがない？",
      switch_to_signup_link: "新規登録",
      signup_title: "新規登録",
      placeholder_username: "ユーザー名",
      placeholder_email: "メールアドレス",
      btn_send_code: "送信",
      placeholder_verify_code: "認証コード",
      btn_signup: "登録",
      switch_to_login_text: "作成済み？",
      switch_to_login_link: "ログイン",
      account_title: "アカウント情報",
      account_username: "ユーザー名",
      account_email: "メールアドレス",
      account_total_cards: "保有カード数",
      btn_back: "戻る",
      tab_global_cards: "公開カード一覧",
      search_placeholder_cards: "カードを検索...",
      no_public_cards: "公開されているカードはありません",
  loading_cards: "カードを読み込み中...",
      btn_add_to_folder: "フォルダに追加",
      select_folder: "フォルダを選択",
      success_add_card: "カードを追加しました",
      error_add_card: "カードの追加に失敗しました",
    },
    en: {
      btn_create_folder: "New Folder",
    theme_sand: "Sand & Cream",
    theme_dark: "Dark Mode",
    theme_blue: "Blue",
    theme_sakura: "Sakura",
    theme_forest: "Forest",
    theme_autumn: "Autumn",
    theme_nord: "Nord",
    theme_lavender: "Lavender",
    theme_matcha: "Matcha",
    theme_sunset: "Sunset",
    theme_monochrome: "Monochrome",
    theme_ocean: "Ocean",
    theme_cyberpunk: "Cyberpunk",
    theme_wabi_sabi: "Wabi-Sabi",
    theme_eclipse: "Eclipse",
    theme_midnight: "Midnight",
    theme_shadow: "Shadow",
    theme_polar: "Polar",
    theme_amethyst: "Amethyst",
    theme_moss: "Moss",
      badge_private: "Private",
      badge_public: "Public",
      open_folder: "Open",
      close_folder_tab: "Close folder tab",
      close_study_tab: "Close study tab",
      study_label: "Study",
      theme_label: "Theme",
      account_label: "Account",
      settings_label: "Settings",
      theme_panel_title: "Theme",
      theme_panel_desc: "Switch the color theme to change the look of the whole window.",
      theme_active_badge: "Active",
      account_panel_title: "Account",
      account_panel_desc: "Check your account information and sign-in status.",
      language_panel_title: "Language",
      language_panel_desc: "Switch the display language.",
      tab_my_folders: "My Drive",
      tab_global_folders: "Public Folders",
      search_placeholder: "Search folders...",
      guest_message: "Log in to create folders.",
      guest_login_btn: "Login",
      folder_settings_title: "Folder Settings",
      label_folder_name: "Folder Name",
      placeholder_folder_name: "Folder name",
      label_visibility: "Visibility",
      visibility_private: "Private (only me)",
      visibility_public: "Public (everyone)",
      visibility_shared: "Specific people (coming soon)",
      btn_save: "Save",
      btn_delete: "Delete",
      error_folder_exists: "A folder with the same name already exists",
      error_create_folder: "Error creating folder",
      error_save: "Error saving",
      error_delete: "Error deleting folder",
      confirm_delete_folder: "Are you sure you want to delete this folder?",
      success_import: "Import successful!",
      error_import: "Invalid file format",
      success_export: "Export successful",
      error_export: "Export failed",
      like_tooltip: "Like",
  unlike_tooltip: "Unlike",
  no_public_folders: "No public folders yet",
  loading_folders: "Loading folders...",
      login_title: "Login",
      placeholder_login_id: "Email or Username",
      placeholder_password: "Password",
      btn_login: "Login",
      switch_to_signup_text: "No account?",
      switch_to_signup_link: "Sign up",
      signup_title: "Sign Up",
      placeholder_username: "Username",
      placeholder_email: "Email",
      btn_send_code: "Send",
      placeholder_verify_code: "Verification code",
      btn_signup: "Register",
      switch_to_login_text: "Already have one?",
      switch_to_login_link: "Login",
      account_title: "Account Info",
      account_username: "Username",
      account_email: "Email",
      account_total_cards: "Total Cards",
      btn_back: "Back",
      tab_global_cards: "All Public Cards",
      search_placeholder_cards: "Search cards...",
      no_public_cards: "No public cards yet",
  loading_cards: "Loading cards...",
      btn_add_to_folder: "Add to folder",
      select_folder: "Select folder",
      success_add_card: "Card added successfully",
      error_add_card: "Failed to add card",
    },
  }
  return translations[lang]?.[key] || key
}

export default function App({ clerkAvailable }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('app-theme') || 'light')
  const clerkKey = clerkAvailable ? import.meta.env.VITE_CLERK_PUBLISHABLE_KEY : null
  const clerkAppearance = useMemo(() => buildClerkAppearance(theme), [theme])

  const devLogin = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/dev-auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'dev@cardsapp.local' }),
      })
      const data = await res.json()
      if (!res.ok) {
        console.error('Dev auth failed:', data.error || data.message)
        return null
      }
      const session = {
        user: { id: data.email, username: data.username, email: data.email, clerkUserId: data.clerkUserId || '' },
        csrfToken: data.csrfToken,
        token: data.token,
      }
      return session
    } catch (err) {
      console.error('Dev auth error:', err?.message || err)
      return null
    }
  }, [])

  useEffect(() => {
    const handler = (e) => {
      if (e.detail?.theme) {
        setTheme(e.detail.theme)
      }
    }
    window.addEventListener('theme-changed', handler)
    return () => window.removeEventListener('theme-changed', handler)
  }, [])

  const routes = (
    <Routes>
      <Route path="/" element={clerkAvailable ? <ClerkLandingPage /> : JSON.parse(localStorage.getItem('session:v1') || '{}').token ? <Navigate to="/home" replace /> : <LandingPage clerkAvailable={false} onDevLogin={devLogin} />} />
      <Route path="/home" element={clerkAvailable ? <ClerkHomePage /> : <HomePage clerkAvailable={false} devLogin={devLogin} />} />
      <Route path="/account" element={<AccountPage clerkAvailable={clerkAvailable} />} />
      <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
      <Route path="/terms-of-service" element={<TermsOfServicePage />} />
      <Route path="/editor/:folderId" element={<EditorPage />} />
      <Route path="/viewer/:folderId" element={<ViewerPage />} />
      <Route path="/study/:folderId" element={<StudyPage />} />
    </Routes>
  )

  return (
    <BrowserRouter>
      {clerkAvailable && clerkKey ? (
        <ClerkProvider publishableKey={clerkKey} afterSignOutUrl="/" appearance={clerkAppearance}>
          {routes}
        </ClerkProvider>
      ) : (
        routes
      )}
    </BrowserRouter>
  )
}

function ClerkHomePage() {
  const { isSignedIn, isLoaded, getToken } = useAuth()
  const clerk = useClerk()
  return <HomePage clerkAvailable={true} clerkLoaded={isLoaded} isSignedIn={isSignedIn} getToken={getToken} clerk={clerk} />
}

function ClerkLandingPage() {
    const { isLoaded, isSignedIn } = useAuth()
    const clerk = useClerk()
    if (isSignedIn) return <Navigate to="/home" replace />
    return <LandingPage clerkAvailable={true} clerkLoaded={isLoaded} clerk={clerk} />
}

function HomePage({ clerkAvailable, clerkLoaded: clerkLoadedProp, devLogin, isSignedIn: isSignedInProp, getToken: getTokenProp, clerk: clerkProp }) {
  const [searchParams] = useSearchParams()
  const [user, setUser] = useState(() => {
    const session = JSON.parse(localStorage.getItem('session:v1') || '{}')
    return session.user || null
  })
  const [activeTab, setActiveTab] = useState(() => {
    const tab = searchParams.get('tab')
    return ALL_TABS.includes(tab) ? tab : 'my-folders'
  })
  const [contentTabs, setContentTabs] = useState([])
  const [folders, setFolders] = useState([])
  const [globalCards, setGlobalCards] = useState([])
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)

  useEffect(() => {
    const tab = searchParams.get('tab')
    if (ALL_TABS.includes(tab)) {
      requestAnimationFrame(() => {
        setActiveTab(tab)
        setPage(1)
      })
    }
  }, [searchParams])

  useEffect(() => {
    const timeout = setTimeout(() => {
      setSearchQuery(searchInput.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timeout)
  }, [searchInput])
  const [folderTotalPages, setFolderTotalPages] = useState(1)
  const [cardTotalPages, setCardTotalPages] = useState(1)
  const [langMenuOpen, setLangMenuOpen] = useState(false)
  const [theme, setTheme] = useState(() => localStorage.getItem('app-theme') || 'light')
  const [lang, setLang] = useState(() => localStorage.getItem('app-lang') || 'ja')
  const [showSettingsModal, setShowSettingsModal] = useState(false)
  const [editingFolder, setEditingFolder] = useState(null)
  const [showAddToFolderModal, setShowAddToFolderModal] = useState(false)
  const [selectedCard, setSelectedCard] = useState(null)
  const [flippedCards, setFlippedCards] = useState({})
  const [userLoading, setUserLoading] = useState(false)
  const { modalState, showAlert, showConfirm, showPrompt, closeModal, handleConfirm, handlePromptSubmit } = useModal()

  const isSignedIn = clerkAvailable ? isSignedInProp : false
  const clerkLoaded = clerkAvailable ? clerkLoadedProp : true
  const getToken = useMemo(() => clerkAvailable ? getTokenProp : async () => null, [clerkAvailable, getTokenProp])
  const clerk = useMemo(() => clerkAvailable ? clerkProp : {}, [clerkAvailable, clerkProp])
  const exchangingRef = useRef(false)
  const exchangeFailCount = useRef(0)
  const sessionExpiredRef = useRef(false)
  const [foldersLoading, setFoldersLoading] = useState(true)
  const foldersLoadingRef = useRef(false)
  const foldersRetryAfterRef = useRef(0)
  const foldersRequestGenRef = useRef(0)

const loadFolders = useCallback(async () => {
    if (sessionExpiredRef.current) return
    if (userLoading) return
    if (foldersLoadingRef.current) return
    if (Date.now() < foldersRetryAfterRef.current) return
    if (!FOLDER_TABS.includes(activeTab)) return
    const gen = ++foldersRequestGenRef.current
    foldersLoadingRef.current = true
    setFoldersLoading(true)
    if (activeTab === 'my-folders' && !user) {
      setFolders([])
      foldersLoadingRef.current = false
      setFoldersLoading(false)
      return
    }
    const endpoint = '/folders'
    const params = new URLSearchParams({
      page,
      q: searchQuery,
      tab: activeTab,
    })
    try {
      const res = await apiFetch(`${endpoint}?${params}`)
      const data = await res.json()
      if (gen !== foldersRequestGenRef.current) return
      if (data.folders !== undefined) {
        setFolders(data.folders || [])
        const apiTotalPages = data.totalPages || 1
        setFolderTotalPages(apiTotalPages)
        if (activeTab !== 'global-cards' && page > apiTotalPages) setPage(apiTotalPages)
      } else if (data.message) {
        console.error('loadFolders error:', data.message)
      }
    } catch (e) {
      if (gen !== foldersRequestGenRef.current) return
      console.error(e)
      if (e instanceof ApiError && e.status === 429) {
        foldersRetryAfterRef.current = Date.now() + 30000
      }
    } finally {
      if (gen === foldersRequestGenRef.current) {
        foldersLoadingRef.current = false
        setFoldersLoading(false)
      }
    }
  }, [activeTab, page, searchQuery, user, userLoading])

  const toggleFavorite = async (folderId) => {
    if (!user) return
    setFolders(prev => {
      const updated = prev.map(f =>
        f.id === folderId ? { ...f, is_favorite: !f.is_favorite } : f
      )
      return updated.sort((a, b) => (b.is_favorite ? 1 : 0) - (a.is_favorite ? 1 : 0) || b.id - a.id)
    })
    try {
      await apiFetch('/folders/toggle-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ folderId, action: 'favorite' }),
      })
    } catch (e) {
      console.error(e)
      setFolders(prev => {
        const reverted = prev.map(f =>
          f.id === folderId ? { ...f, is_favorite: !f.is_favorite } : f
        )
        return reverted.sort((a, b) => (b.is_favorite ? 1 : 0) - (a.is_favorite ? 1 : 0) || b.id - a.id)
      })
    }
  }

  const toggleLike = async (folderId) => {
    if (!user) return
    setFolders(prev => prev.map(f => {
      if (f.id !== folderId) return f
      const wasLiked = !!f.is_liked
      return { ...f, is_liked: !wasLiked, like_count: (f.like_count || 0) + (wasLiked ? -1 : 1) }
    }))
    try {
      await apiFetch('/folders/toggle-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ folderId, action: 'like' }),
      })
    } catch (e) {
      console.error(e)
      setFolders(prev => prev.map(f => {
        if (f.id !== folderId) return f
        const wasLiked = !!f.is_liked
        return { ...f, is_liked: !wasLiked, like_count: (f.like_count || 0) + (wasLiked ? -1 : 1) }
      }))
    }
  }

  const [globalCardsLoading, setGlobalCardsLoading] = useState(false)
  const globalCardsLoadingRef = useRef(false)
  const globalCardsRetryAfterRef = useRef(0)
  const globalCardsRequestGenRef = useRef(0)

const loadGlobalCards = useCallback(async (pageOverride) => {
    if (sessionExpiredRef.current) return
    if (globalCardsLoadingRef.current) return
    if (Date.now() < globalCardsRetryAfterRef.current) return
    const gen = ++globalCardsRequestGenRef.current
    globalCardsLoadingRef.current = true
    setGlobalCardsLoading(true)
    const requestPage = pageOverride ?? page
    const params = new URLSearchParams({
      page: requestPage,
      search: searchQuery,
    })
    try {
      const res = await apiFetch(`/cards/public?${params}`)
      const data = await res.json()
      if (gen !== globalCardsRequestGenRef.current) return
      if (data.cards) {
        const filteredCards = (data.cards || []).filter(card => {
          const frontContent = (card.front || '').replace(/[<>]/g, '').trim()
          const backContent = (card.back || '').replace(/[<>]/g, '').trim()
          return frontContent || backContent
        })
        setGlobalCards(filteredCards)
        const apiTotalPages = data.totalPages || 1
        setCardTotalPages(apiTotalPages)
        if (page > apiTotalPages) setPage(apiTotalPages)
      }
    } catch (e) {
      if (gen !== globalCardsRequestGenRef.current) return
      console.error(e)
      if (e instanceof ApiError && e.status === 429) {
        globalCardsRetryAfterRef.current = Date.now() + 30000
      }
    } finally {
      if (gen === globalCardsRequestGenRef.current) {
        globalCardsLoadingRef.current = false
        setGlobalCardsLoading(false)
      }
    }
  }, [page, searchQuery])

  useEffect(() => {
    if (CARD_TABS.includes(activeTab)) requestAnimationFrame(() => loadGlobalCards())
  }, [activeTab, loadGlobalCards])

  const exchangeClerkToken = useCallback(async () => {
    if (exchangingRef.current) return
    exchangingRef.current = true
    setUserLoading(true)
    try {
      const clerkToken = await getToken()
      if (!clerkToken) return
      const res = await fetch(`${API_BASE}/clerk-auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clerk_token: clerkToken }),
      })
      const data = await res.json()
      if (!res.ok) {
        console.error('Clerk auth failed:', data.message)
        exchangeFailCount.current += 1
        return
      }
      exchangeFailCount.current = 0
      sessionExpiredRef.current = false
      const session = {
        user: { id: data.email, username: data.username, email: data.email, clerkUserId: data.clerkUserId },
        csrfToken: data.csrfToken,
        token: data.token,
      }
localStorage.setItem('session:v1', JSON.stringify(session))
		setUser(session.user)
	} catch (err) {
		console.warn('Clerk token exchange error:', err?.message || err)
      exchangeFailCount.current += 1
    } finally {
      exchangingRef.current = false
      setUserLoading(false)
    }
  }, [getToken])

  useEffect(() => {
    if (isSignedIn && !user && !userLoading && exchangeFailCount.current < 3) {
      exchangeClerkToken()
    }
    if (!isSignedIn) {
      exchangeFailCount.current = 0
    }
  }, [isSignedIn, user, userLoading, exchangeClerkToken])

  useEffect(() => {
    if (typeof clerk?.addListener !== 'function') return
    const unsubscribe = clerk.addListener(({ event }) => {
      if (event === 'signedOut') {
localStorage.removeItem('session:v1')
    setUser(null)
    setFolders([])
    setGlobalCards([])
    setActiveTab('my-folders')
    sessionExpiredRef.current = false
        exchangeFailCount.current = 0
      }
    })
    return () => { if (typeof unsubscribe === 'function') unsubscribe() }
  }, [clerk])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', localStorage.getItem('app-theme') || 'light')
  }, [])

  useEffect(() => {
    const handleSessionExpired = async () => {
      if (sessionExpiredRef.current) return
      sessionExpiredRef.current = true
      if (isSignedIn && exchangeFailCount.current < 3) {
        exchangeFailCount.current = 0
        await exchangeClerkToken()
        if (!sessionExpiredRef.current) return
      }
      setUser(null)
      setFolders([])
      setGlobalCards([])
      setActiveTab('my-folders')
    }
    window.addEventListener('session-expired', handleSessionExpired)
    return () => window.removeEventListener('session-expired', handleSessionExpired)
  }, [isSignedIn, exchangeClerkToken])

  useEffect(() => {
    if (FOLDER_TABS.includes(activeTab) && !userLoading) requestAnimationFrame(() => loadFolders())
  }, [loadFolders, userLoading, activeTab])

  useEffect(() => {
    const interval = setInterval(() => {
      if (!document.hidden) loadFolders()
    }, 30000)
    return () => clearInterval(interval)
  }, [loadFolders])

  useEffect(() => {
    const handleFocus = () => {
      if (!document.hidden) loadFolders()
    }
    window.addEventListener('focus', handleFocus)
    return () => window.removeEventListener('focus', handleFocus)
  }, [loadFolders])




const handleDevLogin = useCallback(async () => {
        if (exchangingRef.current) return
        exchangingRef.current = true
        setUserLoading(true)
        try {
            const session = await devLogin()
            if (session) {
localStorage.setItem('session:v1', JSON.stringify(session))
    setUser(session.user)
}
} catch (err) {
    console.error('Dev login error:', err?.message || err)
        } finally {
            exchangingRef.current = false
            setUserLoading(false)
        }
    }, [devLogin])

  const handleLogout = () => {
localStorage.removeItem('session:v1')
  setUser(null)
  setFolders([])
  setGlobalCards([])
  setContentTabs([])
  setActiveTab('my-folders')
    if (clerkAvailable && typeof clerk.signOut === 'function') {
      clerk.signOut({ redirectUrl: window.location.origin + '/home' })
    }
  }

  const handleAccountLogin = () => {
    if (clerkAvailable && clerkLoaded && !isSignedIn && typeof clerk.openSignIn === 'function') {
      clerk.openSignIn()
    } else if (isSignedIn) {
      exchangeClerkToken()
    } else if (!clerkAvailable) {
      handleDevLogin()
    }
  }

  const createNewFolder = async () => {
    const title = await showPrompt('Untitled', t('placeholder_folder_name'))
    if (!title || !user) return

    try {
      await apiFetch('/folders/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title }),
      })
      loadFolders()
    } catch (e) {
      if (e instanceof ApiError && (e.message?.includes('同じ名前') || e.message?.includes('already exists'))) {
        showAlert(t('error_folder_exists'))
      } else {
        showAlert(t('error_create_folder'))
      }
    }
  }

  const selectTheme = (newTheme) => {
    setTheme(newTheme)
    localStorage.setItem('app-theme', newTheme)
    document.documentElement.setAttribute('data-theme', newTheme)
    window.dispatchEvent(new CustomEvent('theme-changed', { detail: { theme: newTheme } }))
  }

  const selectLanguage = (newLang) => {
    setLang(newLang)
    localStorage.setItem('app-lang', newLang)
    setLangMenuOpen(false)
  }

  const openFolderSettings = (folder) => {
    setEditingFolder(folder)
    setShowSettingsModal(true)
  }

  const saveFolderSettings = async () => {
    if (!editingFolder || !user) return
    try {
      await apiFetch('/folders/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          folderId: editingFolder.id,
          title: editingFolder.title,
          visibility: editingFolder.visibility,
        }),
      })
      setContentTabs((prev) => prev.map((tab) => (
        tab.id === editingFolder.id ? { ...tab, title: editingFolder.title } : tab
      )))
      setShowSettingsModal(false)
      loadFolders()
    } catch { showAlert(t('error_save')) }
  }

  const exportFolder = async () => {
    if (!editingFolder || !user) return
    try {
      const res = await apiFetch(`/folders/export?folderId=${editingFolder.id}`);
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${editingFolder.title}.json`;
      a.click();
    } catch { showAlert(t('error_export')) }
  }

  const importFolder = async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async (event) => {
        try {
          const folderData = JSON.parse(event.target.result);
          await apiFetch('/folders/import', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ folderData }),
          });
          showAlert(t('success_import'))
          loadFolders();
        } catch { showAlert(t('error_import')) }
      };
      reader.readAsText(file);
    };
    input.click();
  }

  const deleteFolder = async () => {
    const confirmed = await showConfirm(t('confirm_delete_folder'), t('confirm_delete_folder'))
    if (!confirmed || !editingFolder || !user) return
    try {
      await apiFetch('/folders/delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ folderId: editingFolder.id }),
      })
      closeTabsForFolder(editingFolder.id)
      setShowSettingsModal(false)
      loadFolders()
    } catch { showAlert(t('error_delete')) }
  }

  const activeContentTab = contentTabs.find((tab) => tab.key === activeTab) || null
  const isCardTab = activeTab === 'global-cards'
  const isFolderTab = activeTab === 'my-folders' || activeTab === 'global-folders'
  const isUtilityTab = activeTab === 'theme' || activeTab === 'account'
  const totalPages = isCardTab ? cardTotalPages : folderTotalPages
  const isLoading = isCardTab ? globalCardsLoading : foldersLoading
  const navTabs = [
    { key: 'my-folders', label: t('tab_my_folders'), icon: <Folder size={16} aria-hidden="true" /> },
    { key: 'global-folders', label: t('tab_global_folders'), icon: <FolderOpen size={16} aria-hidden="true" /> },
    { key: 'global-cards', label: t('tab_global_cards'), icon: <LayoutGrid size={16} aria-hidden="true" /> },
  ]
  const utilityTabs = [
    { key: 'theme', label: t('theme_label'), icon: <Palette size={16} aria-hidden="true" /> },
    { key: 'account', label: t('account_label'), icon: <User size={16} aria-hidden="true" /> },
  ]
  const contentTabLabel = (tab) => (
    tab.kind === 'study' ? `${t('study_label')}: ${tab.title}` : tab.title
  )
  const contentTabCloseLabel = (tab) => (
    tab.kind === 'study' ? t('close_study_tab') : t('close_folder_tab')
  )

  const handleTabSelect = (tabKey) => {
    if (tabKey === activeTab) return
    setLangMenuOpen(false)
    setActiveTab(tabKey)
    setPage(1)
    if (tabKey === 'global-cards') {
      setGlobalCards([])
      setGlobalCardsLoading(true)
      globalCardsLoadingRef.current = false
      globalCardsRequestGenRef.current++
      loadGlobalCards(1)
    } else if (tabKey === 'my-folders' || tabKey === 'global-folders') {
      setFolders([])
      setFoldersLoading(true)
      foldersLoadingRef.current = false
      foldersRequestGenRef.current++
    }
  }

  const openContentTab = (tab) => {
    setContentTabs((prev) => {
      const existing = prev.findIndex((item) => item.key === tab.key)
      if (existing === -1) return [...prev, tab]
      const next = [...prev]
      next[existing] = { ...next[existing], ...tab }
      return next
    })
    setLangMenuOpen(false)
    setActiveTab(tab.key)
    setPage(1)
    requestAnimationFrame(() => requestAnimationFrame(() => {
      document.getElementById(`os-tab-${tab.key}`)?.focus()
    }))
  }

  const openFolderTab = (folder, canEdit) => openContentTab({
    key: `folder-${folder.id}`,
    kind: 'folder',
    id: folder.id,
    title: folder.title || `Folder ${folder.id}`,
    canEdit: Boolean(canEdit),
    fromTab: activeTab,
  })

  const openStudyTab = (folder) => openContentTab({
    key: `study-${folder.id}`,
    kind: 'study',
    id: folder.id,
    title: folder.title || `Folder ${folder.id}`,
    fromTab: activeTab,
  })

  const closeContentTab = (tabKey) => {
    const closing = contentTabs.find((tab) => tab.key === tabKey)
    setContentTabs((prev) => prev.filter((tab) => tab.key !== tabKey))
    if (activeTab !== tabKey) return
    const fallback = closing?.fromTab && ALL_TABS.includes(closing.fromTab) ? closing.fromTab : 'my-folders'
    setActiveTab(fallback)
    setPage(1)
  }

  const closeTabsForFolder = (folderId) => {
    const closesActive = contentTabs.some((tab) => tab.id === folderId && tab.key === activeTab)
    setContentTabs((prev) => prev.filter((tab) => tab.id !== folderId))
    if (!closesActive) return
    setActiveTab('my-folders')
    setPage(1)
  }

  const handleSearchSubmit = (event) => {
    event.preventDefault()
    const nextQuery = searchInput.trim()
    const queryChanged = nextQuery !== searchQuery
    setSearchQuery(nextQuery)
    setPage(1)
    if (!queryChanged) {
      if (isCardTab) {
        loadGlobalCards(1)
      } else {
        loadFolders()
      }
    }
  }

  const goToPage = (nextPage) => {
    setPage(nextPage)
    if (isCardTab) loadGlobalCards(nextPage)
  }

  return (
    <div className="os-shell">
      <div className="os-tabbar">
        <div className="os-tabgroup os-tabgroup-content" role="tablist" aria-label="CardsApp">
          {navTabs.map(({ key, label, icon }) => (
            <button
              key={key}
              id={`os-tab-${key}`}
              type="button"
              role="tab"
              aria-selected={activeTab === key}
              aria-controls="home-panel"
              className="os-tab"
              onClick={() => handleTabSelect(key)}
            >
              {icon}
              <span>{label}</span>
            </button>
          ))}
          {contentTabs.map((tab) => (
            <div key={tab.key} className="os-folder-tab-slot">
              <button
                id={`os-tab-${tab.key}`}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.key}
                aria-controls="home-panel"
                className="os-tab os-folder-tab"
                onClick={() => handleTabSelect(tab.key)}
              >
                {tab.kind === 'study'
                  ? <BookOpen size={16} aria-hidden="true" />
                  : <Folder size={16} aria-hidden="true" />}
                <span>{contentTabLabel(tab)}</span>
              </button>
              <button
                type="button"
                className="os-folder-tab-close"
                onClick={() => closeContentTab(tab.key)}
                aria-label={`${contentTabCloseLabel(tab)}: ${tab.title}`}
                title={contentTabCloseLabel(tab)}
              >
                <X size={12} />
              </button>
            </div>
          ))}
        </div>

        <div className="os-tabgroup os-tabgroup-utility" role="tablist" aria-label={t('settings_label')}>
          {utilityTabs.map(({ key, label, icon }) => (
            <button
              key={key}
              id={`os-tab-${key}`}
              type="button"
              role="tab"
              aria-selected={activeTab === key}
              aria-controls="home-panel"
              className="os-tab os-utility-tab"
              onClick={() => handleTabSelect(key)}
            >
              {icon}
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      <section id="home-panel" className={`os-window${activeContentTab ? ' os-window-folder' : ''}`} role="tabpanel" aria-labelledby={`os-tab-${activeTab}`}>
        {activeContentTab ? (
          <div className="os-folder-view">
            {activeContentTab.kind === 'study' ? (
              <StudyPage
                key={`study-${activeContentTab.id}`}
                folderId={activeContentTab.id}
                embedded
                onExit={() => closeContentTab(activeContentTab.key)}
              />
            ) : activeContentTab.canEdit ? (
              <EditorPage
                key={`editor-${activeContentTab.id}`}
                folderId={activeContentTab.id}
                embedded
                onExit={() => closeContentTab(activeContentTab.key)}
              />
            ) : (
              <ViewerPage
                key={`viewer-${activeContentTab.id}`}
                folderId={activeContentTab.id}
                title={activeContentTab.title}
                embedded
                onExit={() => closeContentTab(activeContentTab.key)}
              />
            )}
          </div>
        ) : (
        <>
        <header className="os-window-header">
          <h1 className="os-brand">Cards<span>App</span></h1>

          <div className="os-toolbar">
            {!isUtilityTab && (
              <form className="os-search" onSubmit={handleSearchSubmit}>
                <input
                  type="search"
                  aria-label={isCardTab ? t('search_placeholder_cards') : t('search_placeholder')}
                  placeholder={isCardTab ? t('search_placeholder_cards') : t('search_placeholder')}
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
              </form>
            )}

            {user && !isUtilityTab && (
              <button className="os-create-btn" type="button" onClick={createNewFolder}>
                <FolderPlus size={17} /> <span>{t('btn_create_folder')}</span>
              </button>
            )}
          </div>
        </header>

      <div className="os-window-body">

{activeTab === 'theme' && (
  <div className="os-panel">
    <div className="os-panel-head">
      <h2 className="os-panel-title">{t('theme_panel_title')}</h2>
      <p className="os-panel-desc">{t('theme_panel_desc')}</p>
    </div>

    <div className="os-theme-grid">
      {THEME_KEYS.map((themeKey) => {
        const isActiveTheme = theme === themeKey
        return (
          <button
            key={themeKey}
            type="button"
            className={`os-theme-card ${isActiveTheme ? 'active' : ''}`}
            aria-pressed={isActiveTheme}
            onClick={() => selectTheme(themeKey)}
          >
            <span className="os-theme-swatches" aria-hidden="true">
              {THEME_SWATCHES[themeKey].map((color) => (
                <span key={color} style={{ background: color }}></span>
              ))}
            </span>
            <span className="os-theme-name">{t(THEME_LABELS[themeKey])}</span>
            {isActiveTheme && (
              <span className="os-theme-active">
                <Check size={13} /> {t('theme_active_badge')}
              </span>
            )}
          </button>
        )
      })}
    </div>
  </div>
)}

{activeTab === 'account' && (
  <div className="os-panel">
    <div className="os-panel-head">
      <h2 className="os-panel-title">{t('account_panel_title')}</h2>
      <p className="os-panel-desc">{t('account_panel_desc')}</p>
    </div>

    <AccountInfo
      clerkAvailable={clerkAvailable}
      clerkLoaded={clerkLoaded}
      signedIn={isSignedIn}
      user={user}
      lang={lang}
      onLogin={handleAccountLogin}
      onLogout={handleLogout}
    />

    <div className="os-language-card">
      <div className="os-language-info">
        <h3 className="os-language-title">{t('language_panel_title')}</h3>
        <p className="os-language-desc">{t('language_panel_desc')}</p>
      </div>
      <div className="lang-menu">
        <button
          type="button"
          className="lang-btn"
          aria-haspopup="menu"
          aria-expanded={langMenuOpen}
          onClick={() => setLangMenuOpen(!langMenuOpen)}
        >
          <Globe size={15} />
          <span>{lang.toUpperCase()}</span>
        </button>
        {langMenuOpen && (
          <div className="lang-dropdown" role="menu">
            <button
              type="button"
              role="menuitem"
              className={`lang-option ${lang === 'ja' ? 'active' : ''}`}
              onClick={() => selectLanguage('ja')}
            >
              🇯🇵 日本語
            </button>
            <button
              type="button"
              role="menuitem"
              className={`lang-option ${lang === 'en' ? 'active' : ''}`}
              onClick={() => selectLanguage('en')}
            >
              🇺🇸 English
            </button>
          </div>
        )}
      </div>
    </div>
  </div>
)}

{activeTab === 'my-folders' && foldersLoading && folders.length === 0 && (
  <LoadingSpinner text={t('loading_folders')} />
)}

{activeTab === 'my-folders' && !foldersLoading && !user && (
  <div className="os-empty">
    <p>{t('guest_message')}</p>
    <button className="primary-btn" onClick={handleAccountLogin}>{t('guest_login_btn')}</button>
  </div>
)}

{activeTab === 'global-folders' && foldersLoading && folders.length === 0 && (
  <LoadingSpinner text={t('loading_folders')} />
)}

{activeTab === 'global-folders' && !foldersLoading && folders.length === 0 && (
  <div className="os-empty">
    <p>{t('no_public_folders')}</p>
  </div>
)}

{activeTab === 'global-cards' && globalCardsLoading && globalCards.length === 0 && (
  <LoadingSpinner text={t('loading_cards')} />
)}

{activeTab === 'global-cards' && !globalCardsLoading && globalCards.length === 0 && (
  <div className="os-empty">
    <p>{t('no_public_cards')}</p>
  </div>
)}

{(activeTab === 'my-folders' || activeTab === 'global-folders') && folders.length > 0 && (
  <div className="os-folder-grid">
    {folders.map((folder) => {
      const isOwner = activeTab === 'my-folders' || folder.username === user?.username;
      const canEdit = Boolean(user) && activeTab === 'my-folders';
      const cardCount = folder.card_count || folder.cardCount || 0;
      return (
        <div
          key={folder.id}
          className="os-tile"
          role="button"
          tabIndex={0}
          onClick={() => openFolderTab(folder, canEdit)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openFolderTab(folder, canEdit);
            }
          }}
        >
          <div className="folder-actions" onClick={e => e.stopPropagation()}>
            {user && (
              <button
                className={`folder-settings-icon folder-like-btn ${folder.is_liked ? 'is-liked' : ''}`}
                onClick={(e) => { e.stopPropagation(); toggleLike(folder.id) }}
                title={folder.is_liked ? t('unlike_tooltip') : t('like_tooltip')}
              >
                {folder.is_liked ? <Heart size={15} fill="currentColor" /> : <Heart size={15} />}
                {(folder.like_count || 0) > 0 && <span className="like-count">{folder.like_count}</span>}
              </button>
            )}
            {activeTab === 'global-folders' && user && (
              <button
                className={`folder-settings-icon folder-bookmark-btn ${folder.is_favorite ? 'is-favorited' : ''}`}
                onClick={(e) => { e.stopPropagation(); toggleFavorite(folder.id) }}
                title={folder.is_favorite ? 'Remove bookmark' : 'Bookmark'}
              >
                {folder.is_favorite ? <Bookmark size={15} fill="currentColor" /> : <Bookmark size={15} />}
              </button>
            )}
            {cardCount > 0 && (
              <button className="folder-settings-icon" onClick={(e) => { e.stopPropagation(); openStudyTab(folder) }} title="Study">
                <BookOpen size={15} />
              </button>
            )}
            {isOwner && (
              <button className="folder-settings-icon" onClick={(e) => { e.stopPropagation(); openFolderSettings(folder) }}>
                <Settings size={15} />
              </button>
            )}
          </div>

          <div className="os-tile-top">
            <span className="os-tile-count">{cardCount} {lang === 'ja' ? '枚' : 'cards'}</span>
          </div>

          <div className="os-tile-mark" aria-hidden="true">
            <Folder size={36} strokeWidth={1.5} />
          </div>

          <h3 className="os-tile-title">{folder.title}</h3>

          <div className="os-tile-footer">
            <span className="os-tile-badge">
              {activeTab === 'global-folders' && folder.username
                ? `@${folder.username}`
                : folder.visibility === 'public' ? t('badge_public') : t('badge_private')}
            </span>
            <span className="os-tile-open">{t('open_folder')} →</span>
          </div>
        </div>
      );
    })}
  </div>
)}

{activeTab === 'global-cards' && globalCards.length > 0 && (
  <div className="os-folder-grid os-card-grid">
    {globalCards.map(card => (
      <div key={card.id} className="global-card-tile os-card-tile" role="button" tabIndex={0} onClick={() => setFlippedCards(prev => ({...prev, [card.id]: !prev[card.id]}))} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setFlippedCards(prev => ({...prev, [card.id]: !prev[card.id]})); } }}>
        <div className={`global-card-inner ${flippedCards[card.id] ? 'flipped' : ''}`}>
          <div className="global-card-front" style={{ backgroundColor: card.frontBg || 'var(--bg-surface)' }}>
            <CardPreview html={card.front} />
          </div>
          <div className="global-card-back" style={{ backgroundColor: card.backBg || 'var(--bg-surface)' }}>
            <CardPreview html={card.back} />
          </div>
        </div>
        <div className="global-card-folder-info">
          {card.folder_title} • {card.folder_owner}
        </div>
        <button className="global-card-add-btn" onClick={(e) => { e.stopPropagation(); setSelectedCard(card); setShowAddToFolderModal(true) }} title={t('btn_add_to_folder')}>
          <Plus size={16} />
        </button>
      </div>
    ))}
  </div>
)}

        {((isFolderTab && folderTotalPages > 1) || (isCardTab && cardTotalPages > 1)) && (
          <div className="os-pagination">
            <button
              type="button"
              onClick={() => goToPage(page - 1)}
              disabled={page === 1 || isLoading}
              aria-label="Previous page"
            >
              <ChevronLeft size={16} />
            </button>
            <span>{page} / {totalPages}</span>
            <button
              type="button"
              onClick={() => goToPage(page + 1)}
              disabled={page === totalPages || isLoading}
              aria-label="Next page"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>
        </>
        )}
      </section>

      <footer className="os-footer">
        <span>© 2024-2025 CardsApp</span>
        <a href="https://github.com/krluke/Cardsapp" target="_blank" rel="noopener noreferrer" className="footer-github-link">
          &lt;/&gt;github
        </a>
      </footer>




       {showSettingsModal && editingFolder && (
         <div className="modal" onClick={() => setShowSettingsModal(false)}>
           <div className="auth-box" onClick={e => e.stopPropagation()}>
             <button className="close-btn" onClick={() => setShowSettingsModal(false)} aria-label="Close"><X size={20} /></button>
             <h2 className="auth-title">{t('folder_settings_title')}</h2>
             <div className="mb-1">
               <label htmlFor="folder-name-input" style={{fontSize: '14px', fontWeight: 'bold'}}>{t('label_folder_name')}</label>
               <input id="folder-name-input" className="input-field mt-1" value={editingFolder.title} onChange={e => setEditingFolder({...editingFolder, title: e.target.value})} />
             </div>
             <div className="mb-1">
               <label style={{fontSize: '14px', fontWeight: 'bold'}}>{t('label_visibility')}</label>
               <select className="input-field mt-1" value={editingFolder.visibility} onChange={e => setEditingFolder({...editingFolder, visibility: e.target.value})}>
                 <option value="private">{t('visibility_private')}</option>
                 <option value="public">{t('visibility_public')}</option>
                 <option value="shared" disabled>{t('visibility_shared')}</option>
               </select>
             </div>
             <div style={{display:'flex', gap:'10px', marginTop:'20px', flexDirection: 'column'}}>
               <div style={{display:'flex', gap:'10px'}}>
                 <button className="primary-btn" style={{flex:2}} onClick={saveFolderSettings}>{t('btn_save')}</button>
                 <button className="secondary-btn" style={{flex:1, backgroundColor:'#fee2e2', color:'#dc2626', border:'none'}} onClick={deleteFolder}>{t('btn_delete')}</button>
               </div>
               <div style={{display:'flex', gap:'10px'}}>
                 <button className="secondary-btn" style={{flex:1}} onClick={exportFolder}>Export JSON</button>
                 <button className="secondary-btn" style={{flex:1}} onClick={importFolder}>Import JSON</button>
               </div>
             </div>
           </div>
         </div>
       )}
        {showAddToFolderModal && selectedCard && (
    <AddToFolderModal
      card={selectedCard}
      onClose={() => { setShowAddToFolderModal(false); setSelectedCard(null) }}
      onSuccess={(msg) => { setShowAddToFolderModal(false); setSelectedCard(null); showAlert(msg) }}
    />
        )}
        <Modal state={modalState} onClose={closeModal} onConfirm={handleConfirm} onSubmit={handlePromptSubmit} />
      </div>
    )
  }

function PrivacyPolicyPage() {
  return (
    <div className="page-container policy-page">
      <h1>Privacy Policy (Personal Information Protection Policy)</h1>
      <p>This page explains how Cardsapp handles personal information.</p>

      <h2>1. Information We Collect</h2>
      <p>We may collect account information such as username, email address, and usage data needed to operate the service.</p>

      <h2>2. Purpose of Use</h2>
      <p>Collected information is used for authentication, card and folder management, security, and service improvement.</p>

      <h2>3. Data Protection</h2>
      <p>We apply reasonable technical and organizational safeguards to protect personal information.</p>

      <h2>4. Contact</h2>
      <p>For questions about this policy, please contact the service administrator.</p>

      <Link className="secondary-btn policy-back-btn" to="/home">Back to Home</Link>
    </div>
  )
}

function TermsOfServicePage() {
  return (
    <div className="page-container policy-page">
      <h1>Terms of Service</h1>
      <p>By using Cardsapp, you agree to these terms.</p>

      <h2>1. Account Responsibility</h2>
      <p>You are responsible for your account credentials and all activity under your account.</p>

      <h2>2. Acceptable Use</h2>
      <p>You must not misuse the service, attempt unauthorized access, or upload harmful or unlawful content.</p>

      <h2>3. Content</h2>
      <p>You retain ownership of your content and are responsible for what you create, store, and share.</p>

      <h2>4. Service Changes</h2>
      <p>We may modify features or availability as needed for quality, security, and maintenance.</p>

      <Link className="secondary-btn policy-back-btn" to="/home">Back to Home</Link>
    </div>
  )
}
