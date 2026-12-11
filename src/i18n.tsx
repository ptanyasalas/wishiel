import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react'
import type { Currency, DateFormat, Language } from './model'

export type Translate = (text: string, vars?: Record<string, string | number>) => string

export const LOCALES: Record<Language, string> = {
  en: 'en-GB',
  es: 'es-ES',
  ca: 'ca-ES',
}

export const LANGUAGE_OPTIONS: ReadonlyArray<{ value: Language; label: string }> = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Español' },
  { value: 'ca', label: 'Català' },
]

const es: Record<string, string> = {
  // common
  Close: 'Cerrar',
  Cancel: 'Cancelar',
  Delete: 'Eliminar',
  Confirm: 'Confirmar',
  'Save changes': 'Guardar cambios',
  Add: 'Añadir',
  Reset: 'Restablecer',
  'Edit wish': 'Editar deseo',
  Required: 'Obligatorio',
  Optional: 'Opcional',

  // navigation
  Wishlist: 'Lista de deseos',
  History: 'Historial',
  Statistics: 'Estadísticas',
  Achievements: 'Logros',
  Awards: 'Premios',
  Settings: 'Ajustes',
  'Personal space': 'Espacio personal',
  'Expand sidebar': 'Expandir barra lateral',
  'Collapse sidebar': 'Contraer barra lateral',
  'Switch to light theme': 'Cambiar al tema claro',
  'Switch to dark theme': 'Cambiar al tema oscuro',
  'YOUR SPACE': 'TU ESPACIO',
  PERSONAL: 'PERSONAL',

  // wishlist
  'Add a wish': 'Añadir un deseo',
  'Search your wishes': 'Busca en tus deseos',
  'Clear search': 'Borrar búsqueda',
  'Search wishes': 'Buscar deseos',
  'Filter by category': 'Filtrar por categoría',
  'Wishlist view': 'Vista de la lista',
  Cards: 'Tarjetas',
  List: 'Lista',
  'Your list starts here': 'Tu lista empieza aquí',
  'Add your first wish': 'Añade tu primer deseo',
  'No wishes match this search.': 'Ningún deseo coincide con la búsqueda.',
  Waiting: 'Esperando',
  '{n} day': '{n} día',
  '{n} days': '{n} días',
  '{n} month': '{n} mes',
  '{n} months': '{n} meses',
  '{n} year': '{n} año',
  '{n} years': '{n} años',
  '{n} mo': '{n} mes',
  'Due today': 'Vence hoy',
  '{n} days remaining': 'Quedan {n} días',
  '{n} days ago': 'Hace {n} días',
  'Since {date}': 'Desde el {date}',
  'Something to look forward to': 'Algo que esperar',

  // history
  All: 'Todos',
  Achieved: 'Cumplidos',
  Discarded: 'Descartados',
  'Search history': 'Buscar en el historial',
  'History filters': 'Filtros del historial',
  'Nothing in history yet': 'Aún no hay nada en el historial',
  'No matches found': 'No hay coincidencias',
  Waited: 'Esperado',
  'Let go {date}': 'Descartado el {date}',
  'Achieved {date}': 'Cumplido el {date}',
  '{category} · Added {date}': '{category} · Añadido el {date}',

  // statistics
  'Active wishes': 'Deseos activos',
  'Currently on your list': 'Ahora en tu lista',
  'Personal waiting record': 'Récord personal de espera',
  'The longest you’ve waited for a wish': 'Lo que más has esperado un deseo',
  'Wishes discarded': 'Deseos descartados',
  'Things you chose to let go': 'Cosas que decidiste soltar',
  '{n} active wishes': '{n} deseos activos',
  '{duration} personal waiting record': 'Récord personal: {duration}',
  '{n} discarded wishes': '{n} deseos descartados',

  // achievements
  '{n} unlocked': '{n} desbloqueados',
  'Waiting milestones': 'Hitos de espera',
  '{n} days of patience': '{n} días de paciencia',
  '{n} wish reached this milestone': '{n} deseo alcanzó este hito',
  '{n} wishes reached this milestone': '{n} deseos alcanzaron este hito',
  '{n} active wish ready to unlock': '{n} deseo activo listo para desbloquear',
  '{n} active wishes ready to unlock': '{n} deseos activos listos para desbloquear',
  'Keep a wish active to reach this milestone':
    'Mantén un deseo activo para alcanzar este hito',
  'Unlocked {date}': 'Desbloqueado el {date}',
  'Your waiting story': 'Tu historia de espera',

  // settings
  Appearance: 'Apariencia',
  Theme: 'Tema',
  Light: 'Claro',
  Dark: 'Oscuro',
  System: 'Sistema',
  'Accent color': 'Color de acento',
  'Color theme': 'Tema de color',
  'Accent color presets': 'Colores de acento predefinidos',
  'Custom accent': 'Acento personalizado',
  'Custom accent color': 'Color de acento personalizado',
  Blue: 'Azul',
  Violet: 'Violeta',
  Emerald: 'Esmeralda',
  Coral: 'Coral',
  Amber: 'Ámbar',
  Rose: 'Rosa',
  Teal: 'Verde azulado',
  Graphite: 'Grafito',
  Preferences: 'Preferencias',
  'Default display': 'Vista predeterminada',
  'Compact list': 'Lista compacta',
  'Default sorting': 'Orden predeterminado',
  'Newest first': 'Más recientes primero',
  'Oldest first': 'Más antiguos primero',
  Name: 'Nombre',
  'Target date': 'Fecha objetivo',
  'Language & region': 'Idioma y región',
  'App language': 'Idioma de la app',
  'Date format': 'Formato de fecha',
  Currency: 'Moneda',
  'Your categories': 'Tus categorías',
  'New category': 'Nueva categoría',
  'Create a category': 'Crear una categoría',
  'Remove {category}': 'Quitar {category}',
  'Move wishes in this category before removing it.':
    'Mueve los deseos de esta categoría antes de quitarla.',
  'That category already exists.': 'Esa categoría ya existe.',
  'Category added': 'Categoría añadida',
  'Backup & restore': 'Copia de seguridad y restauración',
  'Export a backup': 'Exportar una copia',
  'Export ZIP': 'Exportar ZIP',
  'Restore from backup': 'Restaurar desde una copia',
  'Choose ZIP': 'Elegir ZIP',
  'About Wishiel': 'Acerca de Wishiel',
  'Version {version}': 'Versión {version}',
  'LOCAL BY DESIGN': 'LOCAL POR DISEÑO',
  'Made for the things you’re waiting for': 'Hecho para las cosas que esperas',
  'Nothing leaves this device.': 'Nada sale de este dispositivo.',
  'Milestones unlock automatically as you wait with an active wish.':
    'Los hitos se desbloquean automáticamente mientras esperas con un deseo activo.',
  'Euro (€)': 'Euro (€)',
  'US dollar ($)': 'Dólar estadounidense ($)',
  'British pound (£)': 'Libra esterlina (£)',
  'Swiss franc (CHF)': 'Franco suizo (CHF)',
  'Japanese yen (¥)': 'Yen japonés (¥)',

  // wish form
  'Edit your wish': 'Editar tu deseo',
  'What are you wishing for?': '¿Qué estás deseando?',
  Image: 'Imagen',
  'Upload image': 'Subir imagen',
  'Image URL': 'URL de imagen',
  'Icon cover': 'Portada con icono',
  'Choose an image from your computer': 'Elige una imagen de tu ordenador',
  'JPG, PNG, GIF or WebP · up to 5 MB': 'JPG, PNG, GIF o WebP · hasta 5 MB',
  'Remove image': 'Quitar imagen',
  'Cover preview': 'Vista previa',
  'Search all Material Symbols': 'Buscar en Material Symbols',
  'Cover icon': 'Icono de portada',
  'Image source': 'Origen de la imagen',
  'Showing 48 of {n} matches. Refine your search.':
    'Mostrando 48 de {n} coincidencias. Refina la búsqueda.',
  'No matching icons.': 'No hay iconos coincidentes.',
  'Cover color': 'Color de la portada',
  Notes: 'Notas',
  'A little more about it…': 'Un poco más sobre ello…',
  Category: 'Categoría',
  'Approx. price': 'Precio aproximado',
  Amount: 'Importe',
  'Product link': 'Enlace del producto',
  'Add to wishlist': 'Añadir a la lista',
  'Select date': 'Seleccionar fecha',
  'Previous month': 'Mes anterior',
  'Next month': 'Mes siguiente',
  Today: 'Hoy',
  Clear: 'Borrar',
  'Choose a date': 'Elige una fecha',

  // detail
  'Waiting for': 'Esperando',
  Added: 'Añadido',
  'Open product link': 'Abrir enlace del producto',
  'Let this one go': 'Descartar este deseo',
  'I got this': 'Lo he conseguido',
  'Achievement date': 'Fecha de cumplimiento',
  'Delete permanently': 'Eliminar definitivamente',

  // messages
  'Could not save changes locally.': 'No se pudieron guardar los cambios localmente.',
  'Added to your wishlist': 'Añadido a tu lista de deseos',
  'Wish updated': 'Deseo actualizado',
  'Marked as achieved': 'Marcado como cumplido',
  'Moved to history': 'Movido al historial',
  'Wish permanently deleted': 'Deseo eliminado definitivamente',
  'Permanently delete “{name}”? This cannot be undone.':
    '¿Eliminar «{name}» definitivamente? No se puede deshacer.',
  'Choose a Wishiel ZIP backup.': 'Elige una copia de seguridad ZIP de Wishiel.',
  'Replace your current Wishiel data with this backup?':
    '¿Reemplazar tus datos actuales de Wishiel con esta copia?',
  'Could not read this backup': 'No se pudo leer esta copia de seguridad',
  'Backup restored successfully': 'Copia restaurada correctamente',
  'Backup downloaded': 'Copia descargada',
  'Could not create backup': 'No se pudo crear la copia',
  'Choose an image smaller than 5 MB.': 'Elige una imagen de menos de 5 MB.',
  'Give this wish a name.': 'Ponle un nombre a este deseo.',
  'Enter a valid URL, such as https://example.com.':
    'Introduce una URL válida, como https://example.com.',
  'This ZIP does not contain a Wishiel backup.':
    'Este ZIP no contiene una copia de seguridad de Wishiel.',
  'This backup version is not supported.': 'Esta versión de copia no es compatible.',
  'The backup is missing required application data.':
    'A la copia le faltan datos necesarios de la aplicación.',
  'An image is missing from the backup.': 'Falta una imagen en la copia de seguridad.',
}

const ca: Record<string, string> = {
  // common
  Close: 'Tanca',
  Cancel: 'Cancel·la',
  Delete: 'Elimina',
  Confirm: 'Confirma',
  'Save changes': 'Desa els canvis',
  Add: 'Afegeix',
  Reset: 'Restableix',
  'Edit wish': 'Edita el desig',
  Required: 'Obligatori',
  Optional: 'Opcional',

  // navigation
  Wishlist: 'Llista de desitjos',
  History: 'Historial',
  Statistics: 'Estadístiques',
  Achievements: 'Assoliments',
  Awards: 'Premis',
  Settings: 'Configuració',
  'Personal space': 'Espai personal',
  'Expand sidebar': 'Amplia la barra lateral',
  'Collapse sidebar': 'Col·lapsa la barra lateral',
  'Switch to light theme': 'Canvia al tema clar',
  'Switch to dark theme': 'Canvia al tema fosc',
  'YOUR SPACE': 'EL TEU ESPAI',
  PERSONAL: 'PERSONAL',

  // wishlist
  'Add a wish': 'Afegeix un desig',
  'Search your wishes': 'Cerca als teus desitjos',
  'Clear search': 'Esborra la cerca',
  'Search wishes': 'Cerca desitjos',
  'Filter by category': 'Filtra per categoria',
  'Wishlist view': 'Vista de la llista',
  Cards: 'Targetes',
  List: 'Llista',
  'Your list starts here': 'La teva llista comença aquí',
  'Add your first wish': 'Afegeix el teu primer desig',
  'No wishes match this search.': 'Cap desig coincideix amb la cerca.',
  Waiting: 'Esperant',
  '{n} day': '{n} dia',
  '{n} days': '{n} dies',
  '{n} month': '{n} mes',
  '{n} months': '{n} mesos',
  '{n} year': '{n} any',
  '{n} years': '{n} anys',
  '{n} mo': '{n} mes',
  'Due today': 'Venç avui',
  '{n} days remaining': 'Queden {n} dies',
  '{n} days ago': 'Fa {n} dies',
  'Since {date}': 'Des del {date}',
  'Something to look forward to': 'Alguna cosa per esperar',

  // history
  All: 'Tots',
  Achieved: 'Complerts',
  Discarded: 'Descartats',
  'Search history': "Cerca a l'historial",
  'History filters': "Filtres de l'historial",
  'Nothing in history yet': "Encara no hi ha res a l'historial",
  'No matches found': 'No hi ha coincidències',
  Waited: 'Esperat',
  'Let go {date}': 'Deixat anar el {date}',
  'Achieved {date}': 'Complert el {date}',
  '{category} · Added {date}': '{category} · Afegit el {date}',

  // statistics
  'Active wishes': 'Desitjos actius',
  'Currently on your list': 'Ara a la teva llista',
  'Personal waiting record': "Rècord personal d'espera",
  'The longest you’ve waited for a wish': 'El que més has esperat un desig',
  'Wishes discarded': 'Desitjos descartats',
  'Things you chose to let go': 'Coses que vas decidir deixar anar',
  '{n} active wishes': '{n} desitjos actius',
  '{duration} personal waiting record': 'Rècord personal: {duration}',
  '{n} discarded wishes': '{n} desitjos descartats',

  // achievements
  '{n} unlocked': '{n} desbloquejats',
  'Waiting milestones': "Fites d'espera",
  '{n} days of patience': '{n} dies de paciència',
  '{n} wish reached this milestone': '{n} desig va arribar a aquesta fita',
  '{n} wishes reached this milestone': '{n} desitjos van arribar a aquesta fita',
  '{n} active wish ready to unlock': '{n} desig actiu a punt de desbloquejar',
  '{n} active wishes ready to unlock': '{n} desitjos actius a punt de desbloquejar',
  'Keep a wish active to reach this milestone':
    'Mantén un desig actiu per assolir aquesta fita',
  'Unlocked {date}': 'Desbloquejat el {date}',
  'Your waiting story': "La teva història d'espera",

  // settings
  Appearance: 'Aparença',
  Theme: 'Tema',
  Light: 'Clar',
  Dark: 'Fosc',
  System: 'Sistema',
  'Accent color': "Color d'accent",
  'Color theme': 'Tema de color',
  'Accent color presets': "Colors d'accent predefinits",
  'Custom accent': 'Accent personalitzat',
  'Custom accent color': "Color d'accent personalitzat",
  Blue: 'Blau',
  Violet: 'Violeta',
  Emerald: 'Maragda',
  Coral: 'Coral',
  Amber: 'Ambre',
  Rose: 'Rosa',
  Teal: 'Blau verd',
  Graphite: 'Grafita',
  Preferences: 'Preferències',
  'Default display': 'Visualització per defecte',
  'Compact list': 'Llista compacta',
  'Default sorting': 'Ordre per defecte',
  'Newest first': 'Més recents primer',
  'Oldest first': 'Més antics primer',
  Name: 'Nom',
  'Target date': 'Data objectiu',
  'Language & region': 'Idioma i regió',
  'App language': "Idioma de l'aplicació",
  'Date format': 'Format de data',
  Currency: 'Moneda',
  'Your categories': 'Les teves categories',
  'New category': 'Categoria nova',
  'Create a category': 'Crea una categoria',
  'Remove {category}': 'Treu {category}',
  'Move wishes in this category before removing it.':
    "Mou els desitjos d'aquesta categoria abans de treure-la.",
  'That category already exists.': 'Aquesta categoria ja existeix.',
  'Category added': 'Categoria afegida',
  'Backup & restore': 'Còpia de seguretat i restauració',
  'Export a backup': 'Exporta una còpia',
  'Export ZIP': 'Exporta ZIP',
  'Restore from backup': "Restaura des d'una còpia",
  'Choose ZIP': 'Tria ZIP',
  'About Wishiel': 'Quant a Wishiel',
  'Version {version}': 'Versió {version}',
  'LOCAL BY DESIGN': 'LOCAL PER DISSENY',
  'Made for the things you’re waiting for': 'Fet per a les coses que esperes',
  'Nothing leaves this device.': 'Res surt d’aquest dispositiu.',
  'Milestones unlock automatically as you wait with an active wish.':
    'Les fites es desbloquegen automàticament mentre esperes amb un desig actiu.',
  'Euro (€)': 'Euro (€)',
  'US dollar ($)': 'Dòlar dels EUA ($)',
  'British pound (£)': 'Lliura esterlina (£)',
  'Swiss franc (CHF)': 'Franc suís (CHF)',
  'Japanese yen (¥)': 'Ien japonès (¥)',

  // wish form
  'Edit your wish': 'Edita el teu desig',
  'What are you wishing for?': 'Què estàs desitjant?',
  Image: 'Imatge',
  'Upload image': 'Puja una imatge',
  'Image URL': 'URL de la imatge',
  'Icon cover': 'Portada amb icona',
  'Choose an image from your computer': 'Tria una imatge del teu ordinador',
  'JPG, PNG, GIF or WebP · up to 5 MB': 'JPG, PNG, GIF o WebP · fins a 5 MB',
  'Remove image': 'Treu la imatge',
  'Cover preview': 'Previsualització',
  'Search all Material Symbols': 'Cerca a Material Symbols',
  'Cover icon': 'Icona de portada',
  'Image source': "Origen de la imatge",
  'Showing 48 of {n} matches. Refine your search.':
    'Mostrant 48 de {n} coincidències. Refina la cerca.',
  'No matching icons.': 'No hi ha icones coincidents.',
  'Cover color': 'Color de la portada',
  Notes: 'Notes',
  'A little more about it…': 'Una mica més sobre això…',
  Category: 'Categoria',
  'Approx. price': 'Preu aproximat',
  Amount: 'Import',
  'Product link': 'Enllaç del producte',
  'Add to wishlist': 'Afegeix a la llista',
  'Select date': 'Selecciona la data',
  'Previous month': 'Mes anterior',
  'Next month': 'Mes següent',
  Today: 'Avui',
  Clear: 'Esborra',
  'Choose a date': 'Tria una data',

  // detail
  'Waiting for': 'Esperant',
  Added: 'Afegit',
  'Open product link': "Obre l'enllaç del producte",
  'Let this one go': 'Descarta aquest desig',
  'I got this': 'Ho he aconseguit',
  'Achievement date': 'Data de compliment',
  'Delete permanently': 'Elimina definitivament',

  // messages
  'Could not save changes locally.': "No s'han pogut desar els canvis localment.",
  'Added to your wishlist': 'Afegit a la teva llista de desitjos',
  'Wish updated': 'Desig actualitzat',
  'Marked as achieved': 'Marcat com a complert',
  'Moved to history': "Mogut a l'historial",
  'Wish permanently deleted': 'Desig eliminat definitivament',
  'Permanently delete “{name}”? This cannot be undone.':
    'Vols eliminar «{name}» definitivament? No es pot desfer.',
  'Choose a Wishiel ZIP backup.': 'Tria una còpia de seguretat ZIP de Wishiel.',
  'Replace your current Wishiel data with this backup?':
    'Vols substituir les teves dades actuals de Wishiel amb aquesta còpia?',
  'Could not read this backup': "No s'ha pogut llegir aquesta còpia de seguretat",
  'Backup restored successfully': 'Còpia restaurada correctament',
  'Backup downloaded': 'Còpia descarregada',
  'Could not create backup': "No s'ha pogut crear la còpia",
  'Choose an image smaller than 5 MB.': 'Tria una imatge de menys de 5 MB.',
  'Give this wish a name.': 'Posa un nom a aquest desig.',
  'Enter a valid URL, such as https://example.com.':
    'Introdueix una URL vàlida, com ara https://example.com.',
  'This ZIP does not contain a Wishiel backup.':
    'Aquest ZIP no conté una còpia de seguretat de Wishiel.',
  'This backup version is not supported.': 'Aquesta versió de còpia no és compatible.',
  'The backup is missing required application data.':
    "A la còpia li falten dades necessàries de l'aplicació.",
  'An image is missing from the backup.': 'Falta una imatge a la còpia de seguretat.',
}

const dictionaries: Record<Language, Record<string, string> | undefined> = {
  en: undefined,
  es,
  ca,
}

export function createTranslator(language: Language): Translate {
  const dictionary = dictionaries[language]
  return (text, vars) => {
    const template = dictionary?.[text] ?? text
    if (!vars) return template
    return template.replace(/\{(\w+)\}/g, (match, key: string) =>
      vars[key] !== undefined ? String(vars[key]) : match,
    )
  }
}

type I18nValue = {
  language: Language
  locale: string
  dateFormat: DateFormat
  currency: Currency
  t: Translate
}

const I18nContext = createContext<I18nValue | null>(null)

export function I18nProvider({
  language,
  dateFormat,
  currency,
  children,
}: {
  language: Language
  dateFormat: DateFormat
  currency: Currency
  children: ReactNode
}) {
  const value = useMemo<I18nValue>(
    () => ({ language, locale: LOCALES[language], dateFormat, currency, t: createTranslator(language) }),
    [language, dateFormat, currency],
  )
  useEffect(() => {
    document.documentElement.lang = language
  }, [language])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nValue {
  const context = useContext(I18nContext)
  if (!context) throw new Error('useI18n must be used inside I18nProvider')
  return context
}
