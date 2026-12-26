import type { LanguageCode } from './types';

export interface Translations {
  appName: string;
  nav: {
    calculator: string;
    graph: string;
    history: string;
  };
  auth: {
    signIn: string;
    signOut: string;
    cloudSynced: string;
    localOnly: string;
    syncNow: string;
    syncing: string;
    syncComplete: string;
    signInPrompt: string;
  };
  toolbar: {
    customize: string;
    exportPdf: string;
    downloadZip: string;
    darkMode: string;
    lightMode: string;
    language: string;
    keypadMode: string;
    layout: string;
  };
  calc: {
    placeholder: string;
    evaluate: string;
    clear: string;
    memory: string;
    ans: string;
    secondFn: string;
    sendToGraph: string;
    copyResult: string;
    copied: string;
    syntaxError: string;
    modes: {
      standard: string;
      scientific: string;
      programmer: string;
    };
    programmer: {
      decimal: string;
      hex: string;
      binary: string;
      octal: string;
      bitOps: string;
    };
    quickConstants: string;
    derivativeQuick: string;
  };
  graph: {
    title: string;
    addFunction: string;
    expressionPlaceholder: string;
    derivative: string;
    integral: string;
    lowerBound: string;
    upperBound: string;
    areaResult: string;
    roots: string;
    noRoots: string;
    presets: string;
    resetView: string;
    zoomIn: string;
    zoomOut: string;
    exportPng: string;
    coordinates: string;
    visible: string;
    hidden: string;
    emptyState: string;
  };
  history: {
    title: string;
    searchPlaceholder: string;
    filters: {
      all: string;
      pinned: string;
      scientific: string;
    };
    empty: string;
    emptyDesc: string;
    clearAll: string;
    confirmClear: string;
    cancel: string;
    loadExpr: string;
    addNote: string;
    saveNote: string;
    delete: string;
    pin: string;
    unpin: string;
    itemsCount: string;
  };
  customize: {
    title: string;
    theme: string;
    themes: { light: string; dark: string; system: string };
    accent: string;
    language: string;
    layout: string;
    layouts: { split: string; focus: string; studio: string };
    density: string;
    densities: { compact: string; comfortable: string; spacious: string };
    fontSize: string;
    precision: string;
    notation: string;
    notations: { auto: string; fixed: string; exponential: string };
    livePreview: string;
    soundFeedback: string;
    resetDefaults: string;
    close: string;
  };
  pdf: {
    title: string;
    subtitle: string;
    reportTitleLabel: string;
    defaultReportTitle: string;
    includeHistory: string;
    includeGraph: string;
    generateBtn: string;
    generating: string;
    cancel: string;
    summaryMeta: string;
    sectionHistory: string;
    sectionGraph: string;
    generatedBy: string;
    noContentSelected: string;
  };
}

export const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  vi: 'Tiếng Việt',
  en: 'English',
  ja: '日本語',
  fr: 'Français',
  es: 'Español',
};

export const TRANSLATIONS: Record<LanguageCode, Translations> = {
  vi: {
    appName: 'CalcuLab',
    nav: {
      calculator: 'Máy tính',
      graph: 'Đồ thị',
      history: 'Lịch sử',
    },
    auth: {
      signIn: 'Đăng nhập tài khoản Google',
      signOut: 'Đăng xuất',
      cloudSynced: 'Đã đồng bộ đám mây',
      localOnly: 'Lưu cục bộ',
      syncNow: 'Đồng bộ lên đám mây',
      syncing: 'Đang đồng bộ...',
      syncComplete: 'Đã đồng bộ',
      signInPrompt: 'Đăng nhập Google để đồng bộ lịch sử, đồ thị và tùy chỉnh trên mọi thiết bị.',
    },
    toolbar: {
      customize: 'Tùy chỉnh',
      exportPdf: 'Xuất PDF',
      downloadZip: 'Tải ZIP (APK)',
      darkMode: 'Chế độ tối',
      lightMode: 'Chế độ sáng',
      language: 'Ngôn ngữ',
      keypadMode: 'Chế độ phím',
      layout: 'Bố cục',
    },
    calc: {
      placeholder: 'Nhập biểu thức toán học, ví dụ: sin(45) + sqrt(16) * pi',
      evaluate: 'Tính',
      clear: 'Xóa',
      memory: 'Bộ nhớ',
      ans: 'Kết quả trước',
      secondFn: '2nd',
      sendToGraph: 'Vẽ đồ thị',
      copyResult: 'Sao chép',
      copied: 'Đã sao chép',
      syntaxError: 'Biểu thức không hợp lệ',
      modes: {
        standard: 'Cơ bản',
        scientific: 'Khoa học',
        programmer: 'Lập trình',
      },
      programmer: {
        decimal: 'Thập phân (DEC)',
        hex: 'Thập lục phân (HEX)',
        binary: 'Nhị phân (BIN)',
        octal: 'Bát phân (OCT)',
        bitOps: 'Phép toán Bitwise',
      },
      quickConstants: 'Hằng số',
      derivativeQuick: 'Đạo hàm d/dx',
    },
    graph: {
      title: 'Phòng Đồ thị Trực quan',
      addFunction: 'Thêm hàm số',
      expressionPlaceholder: 'Nhập f(x), ví dụ: sin(x) * cos(x/2)',
      derivative: "Đạo hàm f'(x)",
      integral: 'Tích phân xác định',
      lowerBound: 'Cận dưới a',
      upperBound: 'Cận trên b',
      areaResult: 'Diện tích ∫ f(x) dx',
      roots: 'Nghiệm ước lượng',
      noRoots: 'Không tìm thấy nghiệm trong vùng nhìn',
      presets: 'Hàm mẫu',
      resetView: 'Đặt lại góc nhìn',
      zoomIn: 'Phóng to',
      zoomOut: 'Thu nhỏ',
      exportPng: 'Lưu PNG',
      coordinates: 'Tọa độ',
      visible: 'Đang hiển thị',
      hidden: 'Đang ẩn',
      emptyState: 'Thêm hàm số f(x) để bắt đầu trực quan hóa đồ thị.',
    },
    history: {
      title: 'Lịch sử Tính toán',
      searchPlaceholder: 'Tìm biểu thức, kết quả hoặc ghi chú...',
      filters: {
        all: 'Tất cả',
        pinned: 'Đã ghim',
        scientific: 'Khoa học',
      },
      empty: 'Chưa có phép tính nào',
      emptyDesc: 'Các phép tính khoa học của bạn sẽ xuất hiện tại đây.',
      clearAll: 'Xóa tất cả',
      confirmClear: 'Xác nhận xóa',
      cancel: 'Hủy',
      loadExpr: 'Nạp vào máy tính',
      addNote: 'Thêm ghi chú',
      saveNote: 'Lưu',
      delete: 'Xóa',
      pin: 'Ghim',
      unpin: 'Bỏ ghim',
      itemsCount: 'mục',
    },
    customize: {
      title: 'Tùy chỉnh Giao diện',
      theme: 'Giao diện sáng / tối',
      themes: { light: 'Sáng', dark: 'Tối', system: 'Hệ thống' },
      accent: 'Màu nhấn chủ đạo',
      language: 'Ngôn ngữ hiển thị',
      layout: 'Bố cục không gian làm việc',
      layouts: { split: 'Chia đôi', focus: 'Tập trung', studio: 'Studio 3 cột' },
      density: 'Mật độ phím bấm',
      densities: { compact: 'Gọn', comfortable: 'Tiêu chuẩn', spacious: 'Thoáng' },
      fontSize: 'Cỡ chữ hiển thị',
      precision: 'Độ chính xác thập phân',
      notation: 'Định dạng số',
      notations: { auto: 'Tự động', fixed: 'Cố định', exponential: 'Khoa học (10ⁿ)' },
      livePreview: 'Xem trước kết quả khi gõ',
      soundFeedback: 'Âm thanh phím bấm nhẹ',
      resetDefaults: 'Khôi phục mặc định',
      close: 'Đóng',
    },
    pdf: {
      title: 'Xuất Báo cáo PDF',
      subtitle: 'Tạo tài liệu PDF độ phân giải cao hỗ trợ đầy đủ tiếng Việt, ký hiệu toán học và ảnh đồ thị.',
      reportTitleLabel: 'Tiêu đề tài liệu',
      defaultReportTitle: 'Báo cáo Tính toán & Phân tích Đồ thị — CalcuLab',
      includeHistory: 'Lịch sử phép tính khoa học',
      includeGraph: 'Ảnh chụp Đồ thị trực quan & Danh sách hàm',
      generateBtn: 'Tải xuống file PDF',
      generating: 'Đang kết xuất PDF...',
      cancel: 'Hủy',
      summaryMeta: 'Nội dung được chọn',
      sectionHistory: '1. Lịch sử Tính toán Khoa học',
      sectionGraph: '2. Biểu đồ & Phân tích Hàm số',
      generatedBy: 'Xuất từ CalcuLab Scientific Workbench',
      noContentSelected: 'Vui lòng chọn ít nhất một mục nội dung để xuất PDF.',
    },
  },
  en: {
    appName: 'CalcuLab',
    nav: {
      calculator: 'Calculator',
      graph: 'Graphing',
      history: 'History',
    },
    auth: {
      signIn: 'Sign in with Google',
      signOut: 'Sign Out',
      cloudSynced: 'Cloud Synced',
      localOnly: 'Local Storage',
      syncNow: 'Sync to Cloud',
      syncing: 'Syncing...',
      syncComplete: 'Synced',
      signInPrompt: 'Sign in with Google to sync history, graphs, and custom UI across devices.',
    },
    toolbar: {
      customize: 'Customize',
      exportPdf: 'Export PDF',
      downloadZip: 'Source ZIP (APK)',
      darkMode: 'Dark Mode',
      lightMode: 'Light Mode',
      language: 'Language',
      keypadMode: 'Keypad',
      layout: 'Layout',
    },
    calc: {
      placeholder: 'Enter a mathematical expression, e.g. sin(45) + sqrt(16) * pi',
      evaluate: 'Evaluate',
      clear: 'Clear',
      memory: 'Memory',
      ans: 'Previous Answer',
      secondFn: '2nd',
      sendToGraph: 'Plot Graph',
      copyResult: 'Copy',
      copied: 'Copied',
      syntaxError: 'Invalid expression',
      modes: {
        standard: 'Basic',
        scientific: 'Scientific',
        programmer: 'Programmer',
      },
      programmer: {
        decimal: 'Decimal (DEC)',
        hex: 'Hexadecimal (HEX)',
        binary: 'Binary (BIN)',
        octal: 'Octal (OCT)',
        bitOps: 'Bitwise Operations',
      },
      quickConstants: 'Constants',
      derivativeQuick: 'Derivative d/dx',
    },
    graph: {
      title: 'Visual Graphing Studio',
      addFunction: 'Add Function',
      expressionPlaceholder: 'Enter f(x), e.g. sin(x) * cos(x/2)',
      derivative: "Derivative f'(x)",
      integral: 'Definite Integral',
      lowerBound: 'Lower a',
      upperBound: 'Upper b',
      areaResult: 'Area ∫ f(x) dx',
      roots: 'Estimated Roots',
      noRoots: 'No roots found in current viewport',
      presets: 'Presets',
      resetView: 'Reset View',
      zoomIn: 'Zoom In',
      zoomOut: 'Zoom Out',
      exportPng: 'Save PNG',
      coordinates: 'Cursor',
      visible: 'Visible',
      hidden: 'Hidden',
      emptyState: 'Add a function f(x) to begin plotting.',
    },
    history: {
      title: 'Calculation History',
      searchPlaceholder: 'Search expressions, results, or notes...',
      filters: {
        all: 'All',
        pinned: 'Pinned',
        scientific: 'Scientific',
      },
      empty: 'No calculations yet',
      emptyDesc: 'Your scientific calculations will appear here.',
      clearAll: 'Clear All',
      confirmClear: 'Confirm Clear',
      cancel: 'Cancel',
      loadExpr: 'Load into calculator',
      addNote: 'Add note',
      saveNote: 'Save',
      delete: 'Delete',
      pin: 'Pin',
      unpin: 'Unpin',
      itemsCount: 'entries',
    },
    customize: {
      title: 'Customize Interface',
      theme: 'Appearance',
      themes: { light: 'Light', dark: 'Dark', system: 'System' },
      accent: 'Accent Color',
      language: 'Display Language',
      layout: 'Workspace Layout',
      layouts: { split: 'Split', focus: 'Focus', studio: '3-Pane Studio' },
      density: 'Keypad Density',
      densities: { compact: 'Compact', comfortable: 'Standard', spacious: 'Spacious' },
      fontSize: 'Display Font Size',
      precision: 'Decimal Precision',
      notation: 'Number Notation',
      notations: { auto: 'Auto', fixed: 'Fixed', exponential: 'Scientific (10ⁿ)' },
      livePreview: 'Live preview while typing',
      soundFeedback: 'Subtle key click sound',
      resetDefaults: 'Reset Defaults',
      close: 'Close',
    },
    pdf: {
      title: 'Export PDF Report',
      subtitle: 'Generate a crisp, print-ready A4 PDF with full Unicode math typography and graph snapshot.',
      reportTitleLabel: 'Document Title',
      defaultReportTitle: 'Scientific Computation & Graph Report — CalcuLab',
      includeHistory: 'Scientific Calculation History',
      includeGraph: 'Visual Graph Snapshot & Function List',
      generateBtn: 'Download PDF File',
      generating: 'Rendering PDF...',
      cancel: 'Cancel',
      summaryMeta: 'Selected Sections',
      sectionHistory: '1. Scientific Calculation History',
      sectionGraph: '2. Visual Function Graph & Analysis',
      generatedBy: 'Exported from CalcuLab Scientific Workbench',
      noContentSelected: 'Please select at least one section to export.',
    },
  },
  ja: {
    appName: 'CalcuLab',
    nav: {
      calculator: '関数電卓',
      graph: 'グラフ',
      history: '履歴',
    },
    auth: {
      signIn: 'Googleでログイン',
      signOut: 'ログアウト',
      cloudSynced: 'クラウド同期済',
      localOnly: 'ローカル保存',
      syncNow: '今すぐ同期',
      syncing: '同期中...',
      syncComplete: '同期完了',
      signInPrompt: 'Googleでログインすると履歴・グラフ・設定をクラウド同期できます。',
    },
    toolbar: {
      customize: 'カスタマイズ',
      exportPdf: 'PDF出力',
      downloadZip: 'ZIP保存 (APK)',
      darkMode: 'ダークモード',
      lightMode: 'ライトモード',
      language: '言語',
      keypadMode: 'キー配列',
      layout: 'レイアウト',
    },
    calc: {
      placeholder: '数式を入力 例: sin(45) + sqrt(16) * pi',
      evaluate: '計算',
      clear: 'クリア',
      memory: 'メモリ',
      ans: '前回の答え',
      secondFn: '2nd',
      sendToGraph: 'グラフ描画',
      copyResult: 'コピー',
      copied: 'コピー済',
      syntaxError: '無効な数式です',
      modes: {
        standard: '標準',
        scientific: '関数',
        programmer: 'プログラマ',
      },
      programmer: {
        decimal: '10進数 (DEC)',
        hex: '16進数 (HEX)',
        binary: '2進数 (BIN)',
        octal: '8進数 (OCT)',
        bitOps: 'ビット演算',
      },
      quickConstants: '定数',
      derivativeQuick: '微分 d/dx',
    },
    graph: {
      title: 'ビジュアルグラフスタジオ',
      addFunction: '関数を追加',
      expressionPlaceholder: 'f(x) を入力 例: sin(x) * cos(x/2)',
      derivative: "導関数 f'(x)",
      integral: '定積分',
      lowerBound: '下限 a',
      upperBound: '上限 b',
      areaResult: '面積 ∫ f(x) dx',
      roots: '近似解 (零点)',
      noRoots: '表示範囲内に解が見つかりません',
      presets: 'プリセット',
      resetView: '表示リセット',
      zoomIn: '拡大',
      zoomOut: '縮小',
      exportPng: 'PNG保存',
      coordinates: '座標',
      visible: '表示中',
      hidden: '非表示',
      emptyState: '関数 f(x) を追加してグラフを描画します。',
    },
    history: {
      title: '計算履歴',
      searchPlaceholder: '数式・結果・メモを検索...',
      filters: {
        all: 'すべて',
        pinned: 'ピン留め',
        scientific: '関数計算',
      },
      empty: '計算履歴はまだありません',
      emptyDesc: '実行した関数計算がここに記録されます。',
      clearAll: 'すべて削除',
      confirmClear: '削除を確定',
      cancel: 'キャンセル',
      loadExpr: '電卓に読み込む',
      addNote: 'メモを追加',
      saveNote: '保存',
      delete: '削除',
      pin: 'ピン留め',
      unpin: '解除',
      itemsCount: '件',
    },
    customize: {
      title: 'インターフェース設定',
      theme: 'テーマ',
      themes: { light: 'ライト', dark: 'ダーク', system: 'システム' },
      accent: 'アクセントカラー',
      language: '表示言語',
      layout: 'レイアウト',
      layouts: { split: '分割', focus: '集中', studio: '3ペイン' },
      density: 'キー密度',
      densities: { compact: 'コンパクト', comfortable: '標準', spacious: 'ゆったり' },
      fontSize: '文字サイズ',
      precision: '小数桁数',
      notation: '数値表記',
      notations: { auto: '自動', fixed: '固定', exponential: '指数 (10ⁿ)' },
      livePreview: '入力中に結果をプレビュー',
      soundFeedback: 'キー操作音',
      resetDefaults: '初期設定に戻す',
      close: '閉じる',
    },
    pdf: {
      title: 'PDFレポート出力',
      subtitle: '計算履歴とグラフ画像を高解像度A4 PDFとして出力します。',
      reportTitleLabel: 'レポートタイトル',
      defaultReportTitle: '数学計算・グラフ解析レポート — CalcuLab',
      includeHistory: '関数計算の履歴',
      includeGraph: 'グラフ画像と関数リスト',
      generateBtn: 'PDFをダウンロード',
      generating: 'PDF生成中...',
      cancel: 'キャンセル',
      summaryMeta: '出力項目',
      sectionHistory: '1. 計算履歴',
      sectionGraph: '2. グラフ解析',
      generatedBy: 'CalcuLab Scientific Workbench より出力',
      noContentSelected: '出力する項目を1つ以上選択してください。',
    },
  },
  fr: {
    appName: 'CalcuLab',
    nav: {
      calculator: 'Calculatrice',
      graph: 'Graphique',
      history: 'Historique',
    },
    auth: {
      signIn: 'Connexion Google',
      signOut: 'Déconnexion',
      cloudSynced: 'Synchronisé',
      localOnly: 'Stockage local',
      syncNow: 'Synchroniser',
      syncing: 'Synchronisation...',
      syncComplete: 'Synchronisé',
      signInPrompt: 'Connectez-vous avec Google pour synchroniser historique, graphiques et préférences.',
    },
    toolbar: {
      customize: 'Personnaliser',
      exportPdf: 'Exporter PDF',
      downloadZip: 'ZIP (APK)',
      darkMode: 'Mode sombre',
      lightMode: 'Mode clair',
      language: 'Langue',
      keypadMode: 'Clavier',
      layout: 'Disposition',
    },
    calc: {
      placeholder: 'Entrez une expression, ex : sin(45) + sqrt(16) * pi',
      evaluate: 'Calculer',
      clear: 'Effacer',
      memory: 'Mémoire',
      ans: 'Réponse préc.',
      secondFn: '2nd',
      sendToGraph: 'Tracer',
      copyResult: 'Copier',
      copied: 'Copié',
      syntaxError: 'Expression invalide',
      modes: {
        standard: 'Standard',
        scientific: 'Scientifique',
        programmer: 'Programmeur',
      },
      programmer: {
        decimal: 'Décimal (DEC)',
        hex: 'Hexadécimal (HEX)',
        binary: 'Binaire (BIN)',
        octal: 'Octal (OCT)',
        bitOps: 'Opérations binaires',
      },
      quickConstants: 'Constantes',
      derivativeQuick: 'Dérivée d/dx',
    },
    graph: {
      title: 'Studio Graphique',
      addFunction: 'Ajouter fonction',
      expressionPlaceholder: 'Entrez f(x), ex : sin(x) * cos(x/2)',
      derivative: "Dérivée f'(x)",
      integral: 'Intégrale définie',
      lowerBound: 'Borne a',
      upperBound: 'Borne b',
      areaResult: 'Aire ∫ f(x) dx',
      roots: 'Racines estimées',
      noRoots: 'Aucune racine dans la vue',
      presets: 'Modèles',
      resetView: 'Réinitialiser',
      zoomIn: 'Zoomer',
      zoomOut: 'Dézoomer',
      exportPng: 'PNG',
      coordinates: 'Curseur',
      visible: 'Visible',
      hidden: 'Masqué',
      emptyState: 'Ajoutez une fonction f(x) pour tracer la courbe.',
    },
    history: {
      title: 'Historique',
      searchPlaceholder: 'Rechercher une expression ou note...',
      filters: {
        all: 'Tout',
        pinned: 'Épinglés',
        scientific: 'Scientifique',
      },
      empty: 'Aucun calcul enregistré',
      emptyDesc: 'Vos calculs scientifiques apparaîtront ici.',
      clearAll: 'Tout effacer',
      confirmClear: 'Confirmer',
      cancel: 'Annuler',
      loadExpr: 'Charger',
      addNote: 'Ajouter note',
      saveNote: 'Enregistrer',
      delete: 'Supprimer',
      pin: 'Épingler',
      unpin: 'Détacher',
      itemsCount: 'entrées',
    },
    customize: {
      title: "Personnaliser l'interface",
      theme: 'Apparence',
      themes: { light: 'Clair', dark: 'Sombre', system: 'Système' },
      accent: "Couleur d'accent",
      language: 'Langue',
      layout: 'Disposition',
      layouts: { split: 'Divisé', focus: 'Focus', studio: 'Studio 3 volets' },
      density: 'Densité',
      densities: { compact: 'Compact', comfortable: 'Standard', spacious: 'Aéré' },
      fontSize: 'Taille du texte',
      precision: 'Précision décimale',
      notation: 'Notation',
      notations: { auto: 'Auto', fixed: 'Fixe', exponential: 'Scientifique' },
      livePreview: 'Aperçu en direct',
      soundFeedback: 'Son des touches',
      resetDefaults: 'Réinitialiser',
      close: 'Fermer',
    },
    pdf: {
      title: 'Exporter en PDF',
      subtitle: 'Générez un rapport A4 haute définition avec historique et graphique.',
      reportTitleLabel: 'Titre du rapport',
      defaultReportTitle: 'Rapport de Calcul & Analyse — CalcuLab',
      includeHistory: 'Historique scientifique',
      includeGraph: 'Capture graphique & fonctions',
      generateBtn: 'Télécharger PDF',
      generating: 'Création du PDF...',
      cancel: 'Annuler',
      summaryMeta: 'Sections incluses',
      sectionHistory: '1. Historique des Calculs',
      sectionGraph: '2. Analyse Graphique',
      generatedBy: 'Exporté depuis CalcuLab Scientific Workbench',
      noContentSelected: 'Sélectionnez au moins une section.',
    },
  },
  es: {
    appName: 'CalcuLab',
    nav: {
      calculator: 'Calculadora',
      graph: 'Gráficos',
      history: 'Historial',
    },
    auth: {
      signIn: 'Acceder con Google',
      signOut: 'Cerrar sesión',
      cloudSynced: 'Sincronizado',
      localOnly: 'Almacenamiento local',
      syncNow: 'Sincronizar ahora',
      syncing: 'Sincronizando...',
      syncComplete: 'Sincronizado',
      signInPrompt: 'Inicia sesión con Google para sincronizar tu historial, gráficos y ajustes.',
    },
    toolbar: {
      customize: 'Personalizar',
      exportPdf: 'Exportar PDF',
      downloadZip: 'ZIP (APK)',
      darkMode: 'Modo oscuro',
      lightMode: 'Modo claro',
      language: 'Idioma',
      keypadMode: 'Teclado',
      layout: 'Diseño',
    },
    calc: {
      placeholder: 'Escribe una expresión, ej: sin(45) + sqrt(16) * pi',
      evaluate: 'Calcular',
      clear: 'Limpiar',
      memory: 'Memoria',
      ans: 'Resultado ant.',
      secondFn: '2nd',
      sendToGraph: 'Graficar',
      copyResult: 'Copiar',
      copied: 'Copiado',
      syntaxError: 'Expresión inválida',
      modes: {
        standard: 'Básico',
        scientific: 'Científico',
        programmer: 'Programador',
      },
      programmer: {
        decimal: 'Decimal (DEC)',
        hex: 'Hexadecimal (HEX)',
        binary: 'Binario (BIN)',
        octal: 'Octal (OCT)',
        bitOps: 'Operaciones Bitwise',
      },
      quickConstants: 'Constantes',
      derivativeQuick: 'Derivada d/dx',
    },
    graph: {
      title: 'Estudio Gráfico Visual',
      addFunction: 'Añadir función',
      expressionPlaceholder: 'Escribe f(x), ej: sin(x) * cos(x/2)',
      derivative: "Derivada f'(x)",
      integral: 'Integral definida',
      lowerBound: 'Límite a',
      upperBound: 'Límite b',
      areaResult: 'Área ∫ f(x) dx',
      roots: 'Raíces estimadas',
      noRoots: 'Sin raíces en la vista actual',
      presets: 'Ejemplos',
      resetView: 'Restablecer vista',
      zoomIn: 'Acercar',
      zoomOut: 'Alejar',
      exportPng: 'Guardar PNG',
      coordinates: 'Coordenadas',
      visible: 'Visible',
      hidden: 'Oculto',
      emptyState: 'Añade una función f(x) para comenzar a graficar.',
    },
    history: {
      title: 'Historial de Cálculos',
      searchPlaceholder: 'Buscar expresiones, resultados o notas...',
      filters: {
        all: 'Todos',
        pinned: 'Fijados',
        scientific: 'Científico',
      },
      empty: 'Sin cálculos aún',
      emptyDesc: 'Tus cálculos científicos aparecerán aquí.',
      clearAll: 'Borrar todo',
      confirmClear: 'Confirmar',
      cancel: 'Cancelar',
      loadExpr: 'Cargar en calculadora',
      addNote: 'Añadir nota',
      saveNote: 'Guardar',
      delete: 'Eliminar',
      pin: 'Fijar',
      unpin: 'Desfijar',
      itemsCount: 'elementos',
    },
    customize: {
      title: 'Personalizar Interfaz',
      theme: 'Apariencia',
      themes: { light: 'Claro', dark: 'Oscuro', system: 'Sistema' },
      accent: 'Color de acento',
      language: 'Idioma',
      layout: 'Distribución',
      layouts: { split: 'Dividido', focus: 'Enfoque', studio: 'Estudio 3 paneles' },
      density: 'Densidad',
      densities: { compact: 'Compacto', comfortable: 'Estándar', spacious: 'Amplio' },
      fontSize: 'Tamaño de fuente',
      precision: 'Precisión decimal',
      notation: 'Notación',
      notations: { auto: 'Automática', fixed: 'Fija', exponential: 'Científica' },
      livePreview: 'Vista previa en vivo',
      soundFeedback: 'Sonido al pulsar teclas',
      resetDefaults: 'Restablecer valores',
      close: 'Cerrar',
    },
    pdf: {
      title: 'Exportar Informe PDF',
      subtitle: 'Crea un documento A4 de alta nitidez con historial y gráfico.',
      reportTitleLabel: 'Título del documento',
      defaultReportTitle: 'Informe de Cálculo y Gráficos — CalcuLab',
      includeHistory: 'Historial científico',
      includeGraph: 'Imagen del gráfico y funciones',
      generateBtn: 'Descargar PDF',
      generating: 'Generando PDF...',
      cancel: 'Cancelar',
      summaryMeta: 'Secciones seleccionadas',
      sectionHistory: '1. Historial de Cálculos',
      sectionGraph: '2. Análisis Gráfico',
      generatedBy: 'Exportado desde CalcuLab Scientific Workbench',
      noContentSelected: 'Selecciona al menos una sección para exportar.',
    },
  },
};
