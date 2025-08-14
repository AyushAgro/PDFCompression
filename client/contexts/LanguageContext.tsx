import React, { createContext, useContext, useState } from 'react';

type Language = 'en' | 'es' | 'fr' | 'de' | 'it' | 'pt' | 'ru' | 'ja' | 'ko' | 'zh';

interface Translations {
  // Navigation
  tools: string;
  dpiAnalyzer: string;
  editPdf: string;
  compressPdf: string;
  mergePdf: string;
  pdfToImage: string;
  language: string;
  
  // Main page
  title: string;
  subtitle: string;
  features: {
    noFileSize: string;
    browserBased: string;
    printReady: string;
  };
  
  // Tools
  cropRotate: string;
  combineFiles: string;
  reorderPages: string;
  selectPdf: string;
  mergePdfs: string;
  selectFileToCompress: string;
  openDpiAnalyzer: string;
  
  // Common
  cancel: string;
  save: string;
  download: string;
  loading: string;
  error: string;
  success: string;
}

const translations: Record<Language, Translations> = {
  en: {
    tools: 'Tools',
    dpiAnalyzer: 'DPI Analyzer',
    editPdf: 'Edit PDF',
    compressPdf: 'Compress PDF',
    mergePdf: 'Merge PDF',
    pdfToImage: 'PDF to Image',
    language: 'Language',
    title: 'PDF DPI Analyzer & Fixer',
    subtitle: 'Professional PDF tools for Amazon KDP, Etsy, and print services. Check DPI, optimize files, and edit PDFs.',
    features: {
      noFileSize: 'No file size compromise',
      browserBased: 'Browser-based processing',
      printReady: 'Print-ready quality'
    },
    cropRotate: 'Crop & rotate',
    combineFiles: 'Combine multiple files',
    reorderPages: 'Reorder pages',
    selectPdf: 'Select PDF',
    mergePdfs: 'Merge PDFs',
    selectFileToCompress: 'Select File to Compress',
    openDpiAnalyzer: 'Open DPI Analyzer',
    cancel: 'Cancel',
    save: 'Save',
    download: 'Download',
    loading: 'Loading...',
    error: 'Error',
    success: 'Success'
  },
  es: {
    tools: 'Herramientas',
    dpiAnalyzer: 'Analizador DPI',
    editPdf: 'Editar PDF',
    compressPdf: 'Comprimir PDF',
    mergePdf: 'Combinar PDF',
    pdfToImage: 'PDF a Imagen',
    language: 'Idioma',
    title: 'Analizador y Corrector de DPI PDF',
    subtitle: 'Herramientas profesionales de PDF para Amazon KDP, Etsy y servicios de impresión. Verificar DPI, optimizar archivos y editar PDFs.',
    features: {
      noFileSize: 'Sin compromiso de tamaño de archivo',
      browserBased: 'Procesamiento basado en navegador',
      printReady: 'Calidad lista para impresión'
    },
    cropRotate: 'Recortar y rotar',
    combineFiles: 'Combinar múltiples archivos',
    reorderPages: 'Reordenar páginas',
    selectPdf: 'Seleccionar PDF',
    mergePdfs: 'Combinar PDFs',
    selectFileToCompress: 'Seleccionar Archivo para Comprimir',
    openDpiAnalyzer: 'Abrir Analizador DPI',
    cancel: 'Cancelar',
    save: 'Guardar',
    download: 'Descargar',
    loading: 'Cargando...',
    error: 'Error',
    success: 'Éxito'
  },
  fr: {
    tools: 'Outils',
    dpiAnalyzer: 'Analyseur DPI',
    editPdf: 'Modifier PDF',
    compressPdf: 'Compresser PDF',
    mergePdf: 'Fusionner PDF',
    pdfToImage: 'PDF vers Image',
    language: 'Langue',
    title: 'Analyseur et Correcteur DPI PDF',
    subtitle: 'Outils PDF professionnels pour Amazon KDP, Etsy et services d\'impression. Vérifier DPI, optimiser fichiers et modifier PDFs.',
    features: {
      noFileSize: 'Aucun compromis sur la taille du fichier',
      browserBased: 'Traitement basé sur navigateur',
      printReady: 'Qualité prête à imprimer'
    },
    cropRotate: 'Recadrer et faire pivoter',
    combineFiles: 'Combiner plusieurs fichiers',
    reorderPages: 'Réorganiser les pages',
    selectPdf: 'Sélectionner PDF',
    mergePdfs: 'Fusionner PDFs',
    selectFileToCompress: 'Sélectionner Fichier à Compresser',
    openDpiAnalyzer: 'Ouvrir Analyseur DPI',
    cancel: 'Annuler',
    save: 'Sauvegarder',
    download: 'Télécharger',
    loading: 'Chargement...',
    error: 'Erreur',
    success: 'Succès'
  },
  de: {
    tools: 'Werkzeuge',
    dpiAnalyzer: 'DPI-Analysator',
    editPdf: 'PDF bearbeiten',
    compressPdf: 'PDF komprimieren',
    mergePdf: 'PDF zusammenführen',
    pdfToImage: 'PDF zu Bild',
    language: 'Sprache',
    title: 'PDF DPI Analysator & Korrektor',
    subtitle: 'Professionelle PDF-Tools für Amazon KDP, Etsy und Druckdienste. DPI prüfen, Dateien optimieren und PDFs bearbeiten.',
    features: {
      noFileSize: 'Kein Kompromiss bei der Dateigröße',
      browserBased: 'Browser-basierte Verarbeitung',
      printReady: 'Druckfertige Qualität'
    },
    cropRotate: 'Zuschneiden & drehen',
    combineFiles: 'Mehrere Dateien kombinieren',
    reorderPages: 'Seiten neu ordnen',
    selectPdf: 'PDF auswählen',
    mergePdfs: 'PDFs zusammenführen',
    selectFileToCompress: 'Datei zum Komprimieren auswählen',
    openDpiAnalyzer: 'DPI-Analysator öffnen',
    cancel: 'Abbrechen',
    save: 'Speichern',
    download: 'Herunterladen',
    loading: 'Lädt...',
    error: 'Fehler',
    success: 'Erfolgreich'
  },
  it: {
    tools: 'Strumenti',
    dpiAnalyzer: 'Analizzatore DPI',
    editPdf: 'Modifica PDF',
    compressPdf: 'Comprimi PDF',
    mergePdf: 'Unisci PDF',
    pdfToImage: 'PDF a Immagine',
    language: 'Lingua',
    title: 'Analizzatore e Correttore DPI PDF',
    subtitle: 'Strumenti PDF professionali per Amazon KDP, Etsy e servizi di stampa. Controlla DPI, ottimizza file e modifica PDF.',
    features: {
      noFileSize: 'Nessun compromesso sulla dimensione del file',
      browserBased: 'Elaborazione basata su browser',
      printReady: 'Qualità pronta per la stampa'
    },
    cropRotate: 'Ritaglia e ruota',
    combineFiles: 'Combina più file',
    reorderPages: 'Riordina pagine',
    selectPdf: 'Seleziona PDF',
    mergePdfs: 'Unisci PDF',
    selectFileToCompress: 'Seleziona File da Comprimere',
    openDpiAnalyzer: 'Apri Analizzatore DPI',
    cancel: 'Annulla',
    save: 'Salva',
    download: 'Scarica',
    loading: 'Caricamento...',
    error: 'Errore',
    success: 'Successo'
  },
  pt: {
    tools: 'Ferramentas',
    dpiAnalyzer: 'Analisador DPI',
    editPdf: 'Editar PDF',
    compressPdf: 'Comprimir PDF',
    mergePdf: 'Mesclar PDF',
    pdfToImage: 'PDF para Imagem',
    language: 'Idioma',
    title: 'Analisador e Corretor DPI PDF',
    subtitle: 'Ferramentas PDF profissionais para Amazon KDP, Etsy e serviços de impressão. Verificar DPI, otimizar arquivos e editar PDFs.',
    features: {
      noFileSize: 'Sem compromisso no tamanho do arquivo',
      browserBased: 'Processamento baseado em navegador',
      printReady: 'Qualidade pronta para impressão'
    },
    cropRotate: 'Cortar e girar',
    combineFiles: 'Combinar múltiplos arquivos',
    reorderPages: 'Reordenar páginas',
    selectPdf: 'Selecionar PDF',
    mergePdfs: 'Mesclar PDFs',
    selectFileToCompress: 'Selecionar Arquivo para Comprimir',
    openDpiAnalyzer: 'Abrir Analisador DPI',
    cancel: 'Cancelar',
    save: 'Salvar',
    download: 'Baixar',
    loading: 'Carregando...',
    error: 'Erro',
    success: 'Sucesso'
  },
  ru: {
    tools: 'Инструменты',
    dpiAnalyzer: 'Анализатор DPI',
    editPdf: 'Редактировать PDF',
    compressPdf: 'Сжать PDF',
    mergePdf: 'Объединить PDF',
    pdfToImage: 'PDF в изображение',
    language: 'Язык',
    title: 'PDF DPI Анализатор и Корректор',
    subtitle: 'Профессиональные инструменты PDF для Amazon KDP, Etsy и печатных сервисов. Проверка DPI, оптимизация файлов и редактирование PDF.',
    features: {
      noFileSize: 'Без компромиссов в размере файла',
      browserBased: 'Обработка в браузере',
      printReady: 'Качество готовое к печати'
    },
    cropRotate: 'Обрезать и повернуть',
    combineFiles: 'Объединить несколько файлов',
    reorderPages: 'Переупорядочить страницы',
    selectPdf: 'Выбрать PDF',
    mergePdfs: 'Объединить PDF',
    selectFileToCompress: 'Выбрать файл для сжатия',
    openDpiAnalyzer: 'Открыть анализатор DPI',
    cancel: 'Отмена',
    save: 'Сохранить',
    download: 'Скачать',
    loading: 'Загрузка...',
    error: 'Ошибка',
    success: 'Успех'
  },
  ja: {
    tools: 'ツール',
    dpiAnalyzer: 'DPIアナライザー',
    editPdf: 'PDF編集',
    compressPdf: 'PDF圧縮',
    mergePdf: 'PDF結合',
    pdfToImage: 'PDF→画像',
    language: '言語',
    title: 'PDF DPIアナライザー・修正ツール',
    subtitle: 'Amazon KDP、Etsy、印刷サービス向けのプロフェッショナルPDFツール。DPI確認、ファイル最適化、PDF編集。',
    features: {
      noFileSize: 'ファイルサイズの妥協なし',
      browserBased: 'ブラウザベース処理',
      printReady: '印刷対応品質'
    },
    cropRotate: 'トリミング・回転',
    combineFiles: '複数ファイル結合',
    reorderPages: 'ページ並び替え',
    selectPdf: 'PDF選択',
    mergePdfs: 'PDF結合',
    selectFileToCompress: '圧縮するファイルを選択',
    openDpiAnalyzer: 'DPIアナライザーを開く',
    cancel: 'キャンセル',
    save: '保存',
    download: 'ダウンロード',
    loading: '読み込み中...',
    error: 'エラー',
    success: '成功'
  },
  ko: {
    tools: '도구',
    dpiAnalyzer: 'DPI 분석기',
    editPdf: 'PDF 편집',
    compressPdf: 'PDF 압축',
    mergePdf: 'PDF 병합',
    pdfToImage: 'PDF를 이미지로',
    language: '언어',
    title: 'PDF DPI 분석기 및 수정기',
    subtitle: 'Amazon KDP, Etsy 및 인쇄 서비스를 위한 전문 PDF 도구. DPI 확인, 파일 최적화 및 PDF 편집.',
    features: {
      noFileSize: '파일 크기 타협 없음',
      browserBased: '브라우저 기반 처리',
      printReady: '인쇄 준비 품질'
    },
    cropRotate: '자르기 및 회전',
    combineFiles: '여러 파일 결합',
    reorderPages: '페이지 재정렬',
    selectPdf: 'PDF 선택',
    mergePdfs: 'PDF 병합',
    selectFileToCompress: '압축할 파일 선택',
    openDpiAnalyzer: 'DPI 분석기 열기',
    cancel: '취소',
    save: '저장',
    download: '다운로드',
    loading: '로딩 중...',
    error: '오류',
    success: '성공'
  },
  zh: {
    tools: '工具',
    dpiAnalyzer: 'DPI分析器',
    editPdf: '编辑PDF',
    compressPdf: '压缩PDF',
    mergePdf: '合并PDF',
    pdfToImage: 'PDF转图片',
    language: '语言',
    title: 'PDF DPI分析器和修复器',
    subtitle: '为Amazon KDP、Etsy和打印服务提供的专业PDF工具。检查DPI、优化文件和编辑PDF。',
    features: {
      noFileSize: '文件大小无妥协',
      browserBased: '基于浏览器的处理',
      printReady: '打印就绪质量'
    },
    cropRotate: '裁剪和旋转',
    combineFiles: '合并多个文件',
    reorderPages: '重新排序页面',
    selectPdf: '选择PDF',
    mergePdfs: '合并PDF',
    selectFileToCompress: '选择要压缩的文件',
    openDpiAnalyzer: '打开DPI分析器',
    cancel: '取消',
    save: '保存',
    download: '下载',
    loading: '加载中...',
    error: '错误',
    success: '成功'
  }
};

const languageNames: Record<Language, string> = {
  en: 'English',
  es: 'Español',
  fr: 'Français',
  de: 'Deutsch',
  it: 'Italiano',
  pt: 'Português',
  ru: 'Русский',
  ja: '日本語',
  ko: '한국어',
  zh: '中文'
};

interface LanguageContextType {
  language: Language;
  setLanguage: (language: Language) => void;
  t: Translations;
  availableLanguages: Array<{ code: Language; name: string }>;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => {
    // Check localStorage first, then browser language, fallback to English
    const saved = localStorage.getItem('language') as Language;
    if (saved && saved in translations) return saved;
    
    // Check browser language
    const browserLang = navigator.language.split('-')[0] as Language;
    if (browserLang in translations) return browserLang;
    
    return 'en';
  });

  React.useEffect(() => {
    localStorage.setItem('language', language);
  }, [language]);

  const availableLanguages = Object.entries(languageNames).map(([code, name]) => ({
    code: code as Language,
    name
  }));

  return (
    <LanguageContext.Provider value={{
      language,
      setLanguage,
      t: translations[language],
      availableLanguages
    }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
