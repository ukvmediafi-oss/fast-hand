// what the phone gives the app: SQLite, clipboard, sharing, and opening WhatsApp, mail and maps
import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import { AppLauncher } from '@capacitor/app-launcher'
import { Clipboard } from '@capacitor/clipboard'
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite'
import { openStore } from './store.js'

if (Capacitor.isNativePlatform()) window.FHN = {
  async store() {
    const c = new SQLiteConnection(CapacitorSQLite), n = 'fasthand'
    await c.checkConnectionsConsistency().catch(() => {})
    const db = (await c.isConnection(n, false)).result ? await c.retrieveConnection(n, false) : await c.createConnection(n, false, 'no-encryption', 1, false)
    await db.open()
    return openStore(db)
  },
  paste: async () => (await Clipboard.read()).value || '',
  copy: s => Clipboard.write({ string: s }),
  open: async url => { const r = await AppLauncher.openUrl({ url }); if (!r.completed) throw Error('open') },
  async shareFile(name, text) {
    const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 })
    await Share.share({ files: [uri] })
  },
  onBack: f => App.addListener('backButton', () => { if (!f()) App.exitApp() }),
  onPause: f => App.addListener('pause', f)
}
