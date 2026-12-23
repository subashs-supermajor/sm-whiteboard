/**
 * Interface language (Settings → Localization → Language). Covers the
 * toolbar, the Settings window, the header buttons and the board hints;
 * text people write on their boards is never translated.
 */

import { usePreferences, type Language } from './preferences.ts'

type Dict = Record<string, string>

const es: Dict = {
  Note: 'Nota', Link: 'Enlace', 'To-do': 'Tareas', Line: 'Línea', Board: 'Tablero', Column: 'Columna',
  'Add image': 'Imagen', Upload: 'Subir', Draw: 'Dibujar', Sketch: 'Boceto', Color: 'Color', Document: 'Documento',
  Audio: 'Audio', Map: 'Mapa', Video: 'Vídeo', Heading: 'Título', Table: 'Tabla', Comment: 'Comentario',
  'Drag me': 'Arrástrame', 'More tools': 'Más herramientas', Trash: 'Papelera', 'Upload files': 'Subir archivos',
  'Draw mode': 'Modo dibujo', 'Drag to add image': 'Arrastra para añadir una imagen', 'Add comment': 'Añadir comentario',
  Export: 'Exportar', Share: 'Compartir', Home: 'Inicio',
  'Drag tool to create': 'Arrastra una herramienta para crear', 'Shift+drag to marquee select': 'Mayús+arrastrar para seleccionar',
  'Drag canvas to pan': 'Arrastra el lienzo para moverte', 'Scroll to zoom': 'Desplaza para hacer zoom',
  'Swipe or arrow keys to move': 'Desliza o usa las flechas para moverte',
  'Account settings': 'Configuración de la cuenta', 'Emails & notifications': 'Correos y notificaciones',
  Appearance: 'Apariencia', Preferences: 'Preferencias', Localization: 'Idioma y región',
  'Toolbar options': 'Barra de herramientas', Privacy: 'Privacidad',
}

const fr: Dict = {
  Note: 'Note', Link: 'Lien', 'To-do': 'Tâches', Line: 'Ligne', Board: 'Tableau', Column: 'Colonne',
  'Add image': 'Image', Upload: 'Importer', Draw: 'Dessiner', Sketch: 'Croquis', Color: 'Couleur', Document: 'Document',
  Audio: 'Audio', Map: 'Carte', Video: 'Vidéo', Heading: 'Titre', Table: 'Table', Comment: 'Commentaire',
  'Drag me': 'Faites-moi glisser', 'More tools': "Plus d'outils", Trash: 'Corbeille', 'Upload files': 'Importer des fichiers',
  'Draw mode': 'Mode dessin', 'Drag to add image': 'Glissez pour ajouter une image', 'Add comment': 'Ajouter un commentaire',
  Export: 'Exporter', Share: 'Partager', Home: 'Accueil',
  'Drag tool to create': 'Glissez un outil pour créer', 'Shift+drag to marquee select': 'Maj+glisser pour sélectionner',
  'Drag canvas to pan': 'Glissez le fond pour vous déplacer', 'Scroll to zoom': 'Faites défiler pour zoomer',
  'Swipe or arrow keys to move': 'Balayez ou utilisez les flèches',
  'Account settings': 'Paramètres du compte', 'Emails & notifications': 'E-mails et notifications',
  Appearance: 'Apparence', Preferences: 'Préférences', Localization: 'Langue et région',
  'Toolbar options': "Barre d'outils", Privacy: 'Confidentialité',
}

const de: Dict = {
  Note: 'Notiz', Link: 'Link', 'To-do': 'Aufgaben', Line: 'Linie', Board: 'Board', Column: 'Spalte',
  'Add image': 'Bild', Upload: 'Hochladen', Draw: 'Zeichnen', Sketch: 'Skizze', Color: 'Farbe', Document: 'Dokument',
  Audio: 'Audio', Map: 'Karte', Video: 'Video', Heading: 'Überschrift', Table: 'Tabelle', Comment: 'Kommentar',
  'Drag me': 'Zieh mich', 'More tools': 'Weitere Werkzeuge', Trash: 'Papierkorb', 'Upload files': 'Dateien hochladen',
  'Draw mode': 'Zeichenmodus', 'Drag to add image': 'Ziehen, um ein Bild hinzuzufügen', 'Add comment': 'Kommentar hinzufügen',
  Export: 'Exportieren', Share: 'Teilen', Home: 'Start',
  'Drag tool to create': 'Werkzeug ziehen zum Erstellen', 'Shift+drag to marquee select': 'Umschalt+Ziehen zum Auswählen',
  'Drag canvas to pan': 'Hintergrund ziehen zum Verschieben', 'Scroll to zoom': 'Scrollen zum Zoomen',
  'Swipe or arrow keys to move': 'Wischen oder Pfeiltasten zum Bewegen',
  'Account settings': 'Kontoeinstellungen', 'Emails & notifications': 'E-Mails & Benachrichtigungen',
  Appearance: 'Darstellung', Preferences: 'Einstellungen', Localization: 'Sprache & Region',
  'Toolbar options': 'Werkzeugleiste', Privacy: 'Datenschutz',
}

const ja: Dict = {
  Note: 'メモ', Link: 'リンク', 'To-do': 'ToDo', Line: '線', Board: 'ボード', Column: '列',
  'Add image': '画像', Upload: 'アップロード', Draw: '描画', Sketch: 'スケッチ', Color: 'カラー', Document: 'ドキュメント',
  Audio: 'オーディオ', Map: '地図', Video: '動画', Heading: '見出し', Table: '表', Comment: 'コメント',
  'Drag me': 'ドラッグしてください', 'More tools': 'その他のツール', Trash: 'ゴミ箱', 'Upload files': 'ファイルをアップロード',
  'Draw mode': '描画モード', 'Drag to add image': 'ドラッグして画像を追加', 'Add comment': 'コメントを追加',
  Export: 'エクスポート', Share: '共有', Home: 'ホーム',
  'Drag tool to create': 'ツールをドラッグして作成', 'Shift+drag to marquee select': 'Shift+ドラッグで範囲選択',
  'Drag canvas to pan': '背景をドラッグして移動', 'Scroll to zoom': 'スクロールでズーム',
  'Swipe or arrow keys to move': 'スワイプまたは矢印キーで移動',
  'Account settings': 'アカウント設定', 'Emails & notifications': 'メールと通知',
  Appearance: '外観', Preferences: '環境設定', Localization: '言語と地域',
  'Toolbar options': 'ツールバー', Privacy: 'プライバシー',
}

const DICTS: Record<Language, Dict> = { en: {}, es, fr, de, ja }

export function translate(language: Language, text: string): string {
  return DICTS[language]?.[text] ?? text
}

/** t('Note') in the chosen language (English when there is no translation) */
export function useT(): (text: string) => string {
  const language = usePreferences((s) => s.prefs.language)
  return (text: string) => translate(language, text)
}
