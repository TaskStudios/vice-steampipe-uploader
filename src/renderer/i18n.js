// Translations. English is the source language: the code uses the English text as the key, and
// TR maps it to Turkish. A missing key falls back to English, so nothing ever shows blank.
// Loaded by the UI as a plain <script> (window.I18N) and by the backend with require().
//
//   t("Set live on {branch}", { branch })   text with {placeholders}
//   tn(3, "game")                            a count with its noun: "3 games" / "3 oyun"
//   tMsg(message)                            a message from the backend (exact text or a pattern)
(function (root) {
  "use strict";

  const TR = {
    // ---- messages from the backend (core.js, steamcore.js, runner.js, steaminfo.js, backend.js) ----
    "A Depot ID must contain digits only.": "Depot ID yalnızca rakam içermeli.",
    "Add at least one depot.": "En az bir depot ekle.",
    "An upload is already running.": "Zaten süren bir yükleme var.",
    "Can't import while an upload is running.": "Yükleme sürerken içe aktarılamaz.",
    "Can't open the Steam login while an upload is running.": "Yükleme sürerken Steam girişi açılamaz.",
    "Choose a branch.": "Bir dal seç.",
    "Choose a folder.": "Bir klasör seç.",
    "Enter a version number (for example 1.0.3).": "Bir sürüm numarası gir (örneğin 1.0.3).",
    "Entry not found.": "Kayıt bulunamadı.",
    "Game not found.": "Oyun bulunamadı.",
    "Give the game a name.": "Oyuna bir ad ver.",
    "Invalid branch name.": "Geçersiz dal adı.",
    "Invalid entry.": "Geçersiz kayıt.",
    "Notes can be at most 4000 characters.": "Notlar en fazla 4000 karakter olabilir.",
    "Only an uploaded build with a BuildID can be live.": "Yalnızca BuildID'si olan yüklenmiş bir build canlı olabilir.",
    "Only an uploaded build with a BuildID can be set live again.": "Yalnızca BuildID'si olan yüklenmiş bir build yeniden canlıya alınabilir.",
    "Steam can be checked again when the upload has finished.": "Steam, yükleme bitince yeniden kontrol edilebilir.",
    "SteamPipe Uploader needs Steam Core. Install it in Vice → Modules.": "SteamPipe Uploader için Steam Core gerekli. Vice → Modules'tan kur.",
    "The App ID must contain digits only.": "App ID yalnızca rakam içermeli.",
    "The accent color must look like #rrggbb.": "Vurgu rengi #rrggbb biçiminde olmalı.",
    "The same Depot ID is entered twice.": "Aynı Depot ID iki kez girilmiş.",
    "This is SteamPipe Uploader's own data folder.": "Bu, SteamPipe Uploader'ın kendi veri klasörü.",
    "Unknown import source.": "Bilinmeyen içe aktarma kaynağı.",
    "steamcmd can't set the \"default\" branch live; do that in the Steamworks dashboard.": "steamcmd \"default\" dalını canlıya alamaz; bunu Steamworks panelinden yap.",
    "Unknown action.": "Bilinmeyen işlem.",
    "folders must map Depot IDs to folders.": "folders, Depot ID'leri klasörlerle eşlemeli.",
    // Steam Core (steamcore.js)
    "Steam Core is not installed or is turned off. Turn it on in Vice → Modules.": "Steam Core kurulu değil ya da kapalı. Vice → Modules'tan aç.",
    "This Steam Core version is too old. Update Steam Core in Vice → Modules.": "Bu Steam Core sürümü çok eski. Vice → Modules'tan Steam Core'u güncelle.",
    "Steam Core refused the request. Reinstall SteamPipe Uploader so Vice registers its dependency on Steam Core.": "Steam Core isteği reddetti. Vice'ın Steam Core bağımlılığını kaydetmesi için SteamPipe Uploader'ı yeniden kur.",
    "Steam Core did not answer in time. Try again.": "Steam Core zamanında yanıt vermedi. Yeniden dene.",
    "No Steam username is set. Open Steam Core settings to set it up.": "Steam kullanıcı adı girilmemiş. Ayarlamak için Steam Core ayarlarını aç.",
    "steamcmd was not found. Open Steam Core settings to set it up.": "steamcmd bulunamadı. Ayarlamak için Steam Core ayarlarını aç.",
    "The Steam username in Steam Core has invalid characters. Open Steam Core settings to set it up.": "Steam Core'daki Steam kullanıcı adında geçersiz karakterler var. Düzeltmek için Steam Core ayarlarını aç.",
    "Steam Core is updating steamcmd or the SDK. Wait until it has finished.": "Steam Core steamcmd'yi ya da SDK'yı güncelliyor. Bitmesini bekle.",
    // steamcmd hints (runner.js)
    "No saved Steam login. Sign in once with \"Steam login\".": "Kayıtlı Steam girişi yok. \"Steam girişi\" ile bir kez giriş yap.",
    "Steam asked for the password: there is no saved login or it has expired. Sign in again with \"Steam login\".": "Steam şifre istedi: kayıtlı giriş yok ya da süresi dolmuş. \"Steam girişi\" ile yeniden giriş yap.",
    "Steam Guard code required. Sign in with \"Steam login\" and enter the code.": "Steam Guard kodu gerekli. \"Steam girişi\" ile giriş yapıp kodu gir.",
    "Steam did not accept the password. Try again with \"Steam login\".": "Steam şifreyi kabul etmedi. \"Steam girişi\" ile yeniden dene.",
    "Too many login attempts. Wait a while (usually about 30 minutes) and try again.": "Çok fazla giriş denemesi. Bir süre (genelde 30 dakika kadar) bekleyip yeniden dene.",
    "Steam returned no info for this App ID. Check the App ID and that your account has access to this app.": "Steam bu App ID için bilgi döndürmedi. App ID'yi ve hesabının bu uygulamaya erişimi olduğunu kontrol et.",
    "Your account may not upload to this app or depot. Check the \"Edit App Metadata\" and \"Publish App Changes To Steam\" permissions in Steamworks.": "Hesabın bu uygulamaya ya da depot'a yükleme yapamıyor olabilir. Steamworks'te \"Edit App Metadata\" ve \"Publish App Changes To Steam\" izinlerine bak.",
    "Could not connect to Steam. Check your internet connection.": "Steam'e bağlanılamadı. İnternet bağlantını kontrol et.",
    "steamcmd could not read the build script.": "steamcmd build betiğini okuyamadı.",
    "The content folder was not found or is empty.": "İçerik klasörü bulunamadı ya da boş.",
    // Steam live check (steaminfo.js)
    "The Steam login has expired. Press Steam login, then check again.": "Steam girişinin süresi dolmuş. Steam girişi'ne bas, sonra yeniden kontrol et.",
    "steamcmd did not return the app's info. Is the App ID right and does your Steam account have access to it?": "steamcmd uygulamanın bilgisini döndürmedi. App ID doğru mu, Steam hesabının ona erişimi var mı?",
    // notifications (backend.js)
    "Preview finished": "Önizleme bitti",
    "Uploaded to Steam": "Steam'e yüklendi",
    "Upload failed": "Yükleme başarısız",
    "Upload cancelled": "Yükleme iptal edildi",
    // version suggestion (versioning.js)
    "Using the version from the Unity project settings.": "Unity proje ayarlarındaki sürüm kullanılıyor.",
    "First upload with this tool. If the game already has a version, type it.": "Bu araçla ilk yükleme. Oyunun zaten bir sürümü varsa onu yaz.",

    // ---- UI (app.js, index.html) ----
    // index.html
    "Steam login": "Steam girişi",
    "Games": "Oyunlar",
    "+ Add game": "+ Oyun ekle",
    "Settings": "Ayarlar",
    // time and numbers
    "just now": "az önce",
    "{n} min ago": "{n} dk önce",
    "{n} h ago": "{n} sa önce",
    "{m} min {s} s": "{m} dk {s} sn",
    "{s} s": "{s} sn",
    "less than a minute": "bir dakikadan az",
    "about {m} min": "yaklaşık {m} dk",
    "~{m} min": "~{m} dk",
    "about {h} h {m} min": "yaklaşık {h} sa {m} dk",
    "~{h} h {m} min": "~{h} sa {m} dk",
    "{time} left": "{time} kaldı",
    "Scanned {amount}": "Tarandı: {amount}",
    "Uploaded {amount}": "Yüklendi: {amount}",
    "Scan {time} · upload time is known once the scan ends": "Tarama {time} · yükleme süresi tarama bitince belli olur",
    "Estimating time left…": "Kalan süre hesaplanıyor…",
    "{a} and {b}": "{a} ve {b}",
    // Steam Core
    "Checking Steam Core…": "Steam Core kontrol ediliyor…",
    "Steam Core missing": "Steam Core yok",
    "Steam Core error": "Steam Core hatası",
    "steamcmd not found": "steamcmd bulunamadı",
    "No Steam username": "Steam kullanıcı adı yok",
    "SteamPipe Uploader needs Steam Core": "SteamPipe Uploader için Steam Core gerekli",
    "Steam Core holds your Steam username, steamcmd and the Steamworks SDK for all Steam modules.": "Steam Core; Steam kullanıcı adını, steamcmd'yi ve Steamworks SDK'yı tüm Steam modülleri için tutar.",
    "Steam Core is not installed or is turned off.": "Steam Core kurulu değil ya da kapalı.",
    "Open Vice → <b>Modules</b>, then install or turn on <b>Steam Core</b>. This page updates by itself.": "Vice → <b>Modules</b> bölümünü aç, sonra <b>Steam Core</b>'u kur ya da aç. Bu sayfa kendiliğinden güncellenir.",
    "Open Steam Core": "Steam Core'u aç",
    "Open Steam Core settings": "Steam Core ayarlarını aç",
    "steamcmd was not found.": "steamcmd bulunamadı.",
    "No Steam username is set.": "Steam kullanıcı adı girilmemiş.",
    "Enter your password and Steam Guard code in the \"Steam login\" tab. Close the tab when it's done; the login is remembered.": "Şifreni ve Steam Guard kodunu \"Steam login\" sekmesine gir. Bitince sekmeyi kapat; giriş hatırlanır.",
    // sidebar, welcome, import
    "Uploading": "Yükleniyor",
    "the Buhar module": "Buhar modülü",
    "the Buhar desktop app": "Buhar masaüstü uygulaması",
    "an older version": "eski sürüm",
    "Import {games} from {source}": "{source} verilerinden {games} içe aktar",
    "Import your data from {source}": "{source} verilerini içe aktar",
    "Found {what} in {source} ({dir}). Games, version history, logs and look settings are copied here; the old data is left untouched.": "{source} verilerinde {what} bulundu ({dir}). Oyunlar, sürüm geçmişi, günlükler ve görünüm ayarları buraya kopyalanır; eski verilere dokunulmaz.",
    "Import": "İçe aktar",
    "Not now": "Şimdi değil",
    "Importing…": "İçe aktarılıyor…",
    "Imported {games} and {entries}.": "{games} ve {entries} içe aktarıldı.",
    "Choose an old data folder (with config.json)": "Eski bir veri klasörü seç (config.json içeren)",
    "Checking…": "Kontrol ediliyor…",
    "Let's get ready to upload to Steam": "Steam'e yüklemeye hazırlanalım",
    "Three steps. After that every upload is one click and every version is on record.": "Üç adım. Sonrasında her yükleme tek tık, her sürüm kayıt altında.",
    "1. Set up Steam Core (Steam username and steamcmd)": "1. Steam Core'u kur (Steam kullanıcı adı ve steamcmd)",
    "2. Sign in to Steam once": "2. Steam'e bir kez giriş yap",
    "3. Add your game (App ID, Depot ID, build folder)": "3. Oyununu ekle (App ID, Depot ID, build klasörü)",
    "Add game": "Oyun ekle",
    // game page
    "Folder not found: depot {ids}": "Klasör bulunamadı: depot {ids}",
    "Upload only, don't set live": "Yalnızca yükle, canlıya alma",
    "Set live on {branch}": "{branch} dalında canlıya al",
    "Fill from the last {commits}": "Son {commits} ile doldur",
    "Fix": "Düzeltme",
    "New content": "Yeni içerik",
    "Major": "Büyük",
    "From Unity": "Unity'den",
    "Open the build folder in Explorer": "Build klasörünü Gezgin'de aç",
    "Open folder": "Klasörü aç",
    "Open in Steamworks ↗": "Steamworks'te aç ↗",
    "Edit": "Düzenle",
    "New upload": "Yeni yükleme",
    "Version": "Sürüm",
    "After uploading": "Yüklemeden sonra",
    "Steam only lets you change the <b>default</b> branch players get in the Steamworks dashboard.": "Oyuncuların aldığı <b>default</b> dalı yalnızca Steamworks panelinden değiştirilebilir.",
    "What changed in this version?": "Bu sürümde neler değişti?",
    "The first line becomes the build description in Steamworks": "İlk satır Steamworks'te build açıklaması olur",
    "Preview: nothing is uploaded, the build is only checked": "Önizleme: hiçbir şey yüklenmez, build yalnızca kontrol edilir",
    "Run preview": "Önizlemeyi çalıştır",
    "Upload to Steam": "Steam'e yükle",
    "Version history": "Sürüm geçmişi",
    "Search version, notes or BuildID": "Sürüm, not ya da BuildID ara",
    // status badges
    "Running": "Sürüyor",
    "Preview OK": "Önizleme tamam",
    "Uploaded": "Yüklendi",
    "Cancelled": "İptal edildi",
    "Interrupted": "Yarıda kaldı",
    "Failed": "Başarısız",
    // what is live on Steam
    "Live on Steam right now": "Şu an Steam'de canlı",
    "Not confirmed by Steam: steamcmd can't see password-protected branches. Add a publisher Web API key in Steam Core to check them.": "Steam tarafından doğrulanmadı: steamcmd şifreli dalları göremez. Kontrol etmek için Steam Core'a bir publisher Web API anahtarı ekle.",
    "Check again": "Yeniden kontrol et",
    "Checking what is live on Steam…": "Steam'de neyin canlı olduğu kontrol ediliyor…",
    "Not checked on Steam yet.": "Henüz Steam'de kontrol edilmedi.",
    "build {id} (not in this history)": "build {id} (bu geçmişte yok)",
    "Password-protected branches (like develop) are hidden from steamcmd. Add a publisher Web API key in Steam Core to see them; until then their live badge shows what this tool recorded, marked “live?”.": "Şifreli dallar (develop gibi) steamcmd'den gizlenir. Görmek için Steam Core'a bir publisher Web API anahtarı ekle; o zamana kadar canlı rozetleri bu aracın kaydettiğini “live?” işaretiyle gösterir.",
    "Live on Steam": "Steam'de canlı",
    "no branch reported": "hiçbir dal bildirilmedi",
    "checked {when}": "{when} kontrol edildi",
    // history table
    "No uploads yet. After the first upload every version is listed here.": "Henüz yükleme yok. İlk yüklemeden sonra her sürüm burada listelenir.",
    "No entries match the search.": "Aramayla eşleşen kayıt yok.",
    "by AI ({agent})": "yapay zekâ ({agent})",
    "via {by}": "{by} üzerinden",
    "Show details": "Ayrıntıları göster",
    "Log": "Günlük",
    "Delete": "Sil",
    "Status": "Durum",
    "Branch": "Dal",
    "Size": "Boyut",
    "Folder": "Klasör",
    "Date": "Tarih",
    "Delete this entry from the history?": "Bu kayıt geçmişten silinsin mi?",
    "The build on Steam is not touched; only this record is removed.": "Steam'deki build'e dokunulmaz; yalnızca bu kayıt silinir.",
    "Delete entry": "Kaydı sil",
    // version details
    "(marked here after a rollback)": "(geri dönüşten sonra burada işaretlendi)",
    "(at upload)": "(yüklemede)",
    "AI ({agent})": "Yapay zekâ ({agent})",
    "Preview, nothing was set live": "Önizleme, hiçbir şey canlıya alınmadı",
    "Set live on <b>{branch}</b> at upload": "Yüklemede <b>{branch}</b> dalında canlıya alındı",
    "Uploaded only, not set live": "Yalnızca yüklendi, canlıya alınmadı",
    "Copy": "Kopyala",
    "took {time}": "{time} sürdü",
    "Live now": "Şu an canlı",
    "Changes": "Değişiklikler",
    "Started by": "Başlatan",
    "On Steam": "Steam'de",
    "Error": "Hata",
    "Roll back to this build": "Bu build'e geri dön",
    "Players on a branch get v{version} again. Nothing is uploaded.": "Bir daldaki oyuncular yeniden v{version} alır. Hiçbir şey yüklenmez.",
    "Roll back…": "Geri dön…",
    "(what players get)": "(oyuncuların aldığı)",
    "Roll back to v{version}": "v{version} sürümüne geri dön",
    "Steam only lets you set an older build live in Steamworks.": "Steam, eski bir build'i yalnızca Steamworks'te canlıya almana izin verir.",
    "Copy BuildID &amp; open Steamworks": "BuildID'yi kopyala &amp; Steamworks'ü aç",
    "On the <b>Builds</b> page find BuildID {buildId}, choose the branch and click <b>Set build live now</b>.": "<b>Builds</b> sayfasında {buildId} BuildID'sini bul, dalı seç ve <b>Set build live now</b>'a tıkla.",
    "The <b>default</b> branch of a released game also needs a confirmation in the Steam Mobile app.": "Çıkmış bir oyunun <b>default</b> dalı ayrıca Steam Mobile uygulamasında onay ister.",
    "Then record it here so the <b>live</b> badge stays right:": "Sonra <b>live</b> rozeti doğru kalsın diye burada kaydet:",
    "Mark as live": "Canlı olarak işaretle",
    "Newer (←)": "Daha yeni (←)",
    "Older (→)": "Daha eski (→)",
    "Close (Esc)": "Kapat (Esc)",
    "Notes": "Notlar",
    "What changed in this version? Add notes any time.": "Bu sürümde neler değişti? İstediğin zaman not ekleyebilirsin.",
    "Edited {date}.": "Düzenlendi: {date}.",
    "Notes are kept here; the build description on Steam stays as it was uploaded.": "Notlar burada saklanır; Steam'deki build açıklaması yüklendiği gibi kalır.",
    "Live history": "Canlı geçmişi",
    "Save notes": "Notları kaydet",
    "Saved": "Kaydedildi",
    "Notes saved.": "Notlar kaydedildi.",
    "BuildID copied.": "BuildID kopyalandı.",
    "BuildID {buildId} copied. Paste it into the search on the Builds page.": "BuildID {buildId} kopyalandı. Builds sayfasındaki aramaya yapıştır.",
    "v{version} marked as live on {branch}.": "v{version}, {branch} dalında canlı olarak işaretlendi.",
    // upload screen
    "Preparing": "Hazırlanıyor",
    "Connecting to Steam": "Steam'e bağlanılıyor",
    "Scanning files": "Dosyalar taranıyor",
    "Uploading changed files": "Değişen dosyalar yükleniyor",
    "Finishing": "Bitiriliyor",
    "Checking files": "Dosyalar kontrol ediliyor",
    "The preview finished without problems. Nothing was uploaded.": "Önizleme sorunsuz bitti. Hiçbir şey yüklenmedi.",
    "v{version} was uploaded to Steam (BuildID {buildId}).": "v{version} Steam'e yüklendi (BuildID {buildId}).",
    "v{version} was uploaded to Steam.": "v{version} Steam'e yüklendi.",
    "The upload was cancelled.": "Yükleme iptal edildi.",
    "The upload failed.": "Yükleme başarısız oldu.",
    "Starting steamcmd… The first run can take a few minutes while it updates itself.": "steamcmd başlatılıyor… İlk çalıştırmada kendini güncellediği için birkaç dakika sürebilir.",
    "Running preview": "Önizleme çalışıyor",
    "Uploading v{version} to Steam": "v{version} Steam'e yükleniyor",
    "Continue in background": "Arka planda sürdür",
    "Cancel": "İptal",
    "v{version} uploaded": "v{version} yüklendi",
    "Close": "Kapat",
    "Compared to the previous build: {summary}": "Önceki build'e göre: {summary}",
    "Steam only uploads changed files. The whole folder is scanned first; for big games this takes a few minutes.": "Steam yalnızca değişen dosyaları yükler. Önce tüm klasör taranır; büyük oyunlarda bu birkaç dakika sürer.",
    "steamcmd log": "steamcmd günlüğü",
    "Preview…": "Önizleme…",
    "Uploading v{version}…": "v{version} yükleniyor…",
    "Full screen": "Tam ekran",
    "Last run": "Son çalıştırma",
    // settings
    "General": "Genel",
    "Appearance": "Görünüm",
    "Notifications": "Bildirimler",
    "← Back to games": "← Oyunlara dön",
    "Reading Steam Core…": "Steam Core okunuyor…",
    "Steam Core is not available.": "Steam Core kullanılamıyor.",
    "installing…": "kuruluyor…",
    "updating steamcmd…": "steamcmd güncelleniyor…",
    "Steam username": "Steam kullanıcı adı",
    "Not set": "Girilmemiş",
    "Found ✓": "Bulundu ✓",
    "Not found": "Bulunamadı",
    "Not found (steamcmd is not inside an SDK folder)": "Bulunamadı (steamcmd bir SDK klasöründe değil)",
    "Your Steam username, steamcmd and the Steamworks SDK are managed by <b>Steam Core</b> and shared with other Steam modules. Your password is never stored: you sign in once in a terminal tab and steamcmd remembers the login.": "Steam kullanıcı adın, steamcmd ve Steamworks SDK <b>Steam Core</b> tarafından yönetilir ve diğer Steam modülleriyle paylaşılır. Şifren asla saklanmaz: bir terminal sekmesinde bir kez giriş yaparsın, steamcmd girişi hatırlar.",
    "Data": "Veri",
    "Import from an older version": "Eski bir sürümden içe aktar",
    "Choose an old data folder (the one with <code>config.json</code>); games, history and logs are copied. Existing entries are kept.": "Eski bir veri klasörü seç (<code>config.json</code> olan); oyunlar, geçmiş ve günlükler kopyalanır. Mevcut kayıtlar korunur.",
    "Choose folder…": "Klasör seç…",
    "Data folder": "Veri klasörü",
    "Open in Explorer": "Gezgin'de aç",
    "Language": "Dil",
    "Interface language": "Arayüz dili",
    "System": "Sistem",
    "“System” follows the Windows display language.": "“Sistem”, Windows görüntüleme dilini izler.",
    "Theme": "Tema",
    "Violet": "Mor",
    "Forest": "Orman",
    "Night": "Gece",
    "Sand": "Kum",
    "Light": "Açık",
    "Color and style": "Renk ve stil",
    "Accent color": "Vurgu rengi",
    "Buttons, selected items and the progress bar use this color.": "Düğmeler, seçili öğeler ve ilerleme çubuğu bu rengi kullanır.",
    "Theme's": "Temanın",
    "Custom color": "Özel renk",
    "Text size": "Yazı boyutu",
    "Makes the whole interface bigger or smaller.": "Tüm arayüzü büyütür ya da küçültür.",
    "Corners": "Köşeler",
    "How round cards and buttons are.": "Kartların ve düğmelerin ne kadar yuvarlak olduğu.",
    "Density": "Yoğunluk",
    "Line spacing and padding.": "Satır aralığı ve boşluklar.",
    "Compact": "Sıkı",
    "Normal": "Normal",
    "Comfy": "Rahat",
    "Font": "Yazı tipi",
    "Monospace": "Eş aralıklı",
    "Reset to defaults": "Varsayılanlara dön",
    "Desktop notification": "Masaüstü bildirimi",
    "Shows a Windows notification when an upload finishes, fails or is cancelled, also while this tab is closed. Click it to open the game.": "Bir yükleme bittiğinde, başarısız olduğunda ya da iptal edildiğinde, bu sekme kapalıyken bile bir Windows bildirimi gösterir. Oyunu açmak için bildirime tıkla.",
    "Sound": "Ses",
    "Play a sound when an upload finishes.": "Bir yükleme bittiğinde ses çal.",
    // game dialog
    "Edit game": "Oyunu düzenle",
    "Game name": "Oyun adı",
    "Sidebar color": "Kenar çubuğu rengi",
    "Depots": "Depot'lar",
    "+ Add depot": "+ Depot ekle",
    "Build folder (the folder with the game's .exe)": "Build klasörü (oyunun .exe dosyasının olduğu klasör)",
    "Browse…": "Gözat…",
    "Files to exclude (comma separated)": "Hariç tutulacak dosyalar (virgülle ayrılmış)",
    "Adds the Unity folders that should not be shipped": "Oyunla dağıtılmaması gereken Unity klasörlerini ekler",
    "Unity preset": "Unity hazır ayarı",
    "Remove": "Kaldır",
    "Beta branches (comma separated)": "Beta dalları (virgülle ayrılmış)",
    "Create the branch in Steamworks first.": "Dalı önce Steamworks'te oluştur.",
    "Source folder (optional)": "Kaynak klasör (isteğe bağlı)",
    "If it is a git repository, each upload records the commit; if it is a Unity project, the version is suggested from it.": "Bir git deposuysa her yükleme commit'i kaydeder; bir Unity projesiyse sürüm ondan önerilir.",
    "Delete game": "Oyunu sil",
    "Save": "Kaydet",
    "Choose the source folder": "Kaynak klasörü seç",
    "Choose the build folder": "Build klasörünü seç",
    "Delete \"{name}\"?": "\"{name}\" silinsin mi?",
    "The game is removed from this tool. Its history entries and the builds on Steam stay as they are.": "Oyun bu araçtan kaldırılır. Geçmiş kayıtları ve Steam'deki build'ler olduğu gibi kalır.",
    "No log for this entry.": "Bu kayıt için günlük yok.",
  };

  // Backend messages with values in them. Replacement uses $1, $2… from the pattern.
  const TR_PATTERNS = [
    [/^Branch names may only contain letters, digits, - and _: (.*)$/, "Dal adlarında yalnızca harf, rakam, - ve _ olabilir: $1"],
    [/^No uploader data \(config\.json\) found in (.*)$/, "$1 içinde uploader verisi (config.json) bulunamadı"],
    [/^Choose the build folder for depot (.+)\.$/, "Depot $1 için build klasörünü seç."],
    [/^This game has no depot (.+)\.$/, "Bu oyunun $1 numaralı depot'u yok."],
    [/^Folder of depot (.+?) is empty: (.*)$/, "Depot $1 klasörü boş: $2"],
    [/^Folder of depot (.+?) not found: (.*)$/, "Depot $1 klasörü bulunamadı: $2"],
    [/^v(.+?) has already been uploaded \(BuildID (.*?)\)\. Use a higher version number\.$/, "v$1 zaten yüklenmiş (BuildID $2). Daha yüksek bir sürüm numarası kullan."],
    [/^steamcmd exited with code (-?\d+)\. See the log for details\.$/, "steamcmd $1 koduyla kapandı. Ayrıntı için günlüğe bak."],
    [/^steamcmd exited with code (-?\d+)\.$/, "steamcmd $1 koduyla kapandı."],
    [/^Could not start steamcmd: (.*)$/, "steamcmd başlatılamadı: $1"],
    [/^Unexpected error: (.*)$/, "Beklenmeyen hata: $1"],
    // version suggestion (versioning.js)
    [/^Unity is set to version (.+?); the last upload was v(.+)\.$/, "Unity'de sürüm $1 ayarlı; son yükleme v$2 idi."],
    [/^Last upload was v(.+); suggesting a patch bump\.$/, "Son yükleme v$1; yama sürümü öneriliyor."],
    [/^(\d+) commits? since the last upload: looks like fixes only\.$/, "Son yüklemeden bu yana $1 commit: yalnızca düzeltme gibi görünüyor."],
    [/^(\d+) commits? since the last upload: new content or features\.$/, "Son yüklemeden bu yana $1 commit: yeni içerik ya da özellik var."],
    [/^(\d+) commits? since the last upload: a breaking change is marked\.$/, "Son yüklemeden bu yana $1 commit: uyumluluğu bozan bir değişiklik işaretlenmiş."],
    // upload summary (runner.js): "12 files added, 3 changed, 0 removed (1.2 MB new, 300 KB changed)"
    [/^(\d+) files added, (\d+) changed, (\d+) removed \((.*)\)$/, (m, a, c, r, parts) =>
      `${a} dosya eklendi, ${c} değişti, ${r} silindi (${parts.replace(/ new, /g, " yeni, ").replace(/ changed\b/g, " değişen")})`],
  ];

  // Nouns after a count: [English singular, English plural, Turkish]. Turkish keeps the noun
  // singular after a number ("3 oyun").
  const NOUNS = {
    game: ["game", "games", "oyun"],
    depot: ["depot", "depots", "depot"],
    commit: ["commit", "commits", "commit"],
    file: ["file", "files", "dosya"],
    entry: ["history entry", "history entries", "geçmiş kaydı"],
  };

  let lang = "en";

  /** "tr" or "en" for a setting ("system" | "en" | "tr") and the system locale (e.g. "tr-TR"). */
  function resolve(pref, systemLocale) {
    if (pref === "tr" || pref === "en") return pref;
    return /^tr\b/i.test(String(systemLocale || "")) ? "tr" : "en";
  }

  function setLang(pref, systemLocale) { lang = resolve(pref, systemLocale); return lang; }

  function fill(s, vars) {
    return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : m)) : s;
  }

  function t(key, vars) {
    const s = lang === "tr" && Object.prototype.hasOwnProperty.call(TR, key) ? TR[key] : key;
    return fill(s, vars);
  }

  /** A count and its noun. num: the number as it should be shown (default: n). */
  function tn(n, noun, num) {
    const f = NOUNS[noun];
    const shown = num == null ? String(n) : String(num);
    if (!f) return `${shown} ${noun}`;
    return lang === "tr" ? `${shown} ${f[2]}` : `${shown} ${n === 1 ? f[0] : f[1]}`;
  }

  /** A message from the backend in the current language (unknown ones stay as they are). */
  function tMsg(msg) {
    if (lang !== "tr" || !msg) return msg;
    const m = String(msg);
    if (Object.prototype.hasOwnProperty.call(TR, m)) return TR[m];
    for (const [re, rep] of TR_PATTERNS) if (re.test(m)) return m.replace(re, rep);
    return m;
  }

  /** Locale for dates and numbers. */
  function locale() { return lang === "tr" ? "tr-TR" : "en-GB"; }

  const api = { t, tn, tMsg, setLang, resolve, locale, lang: () => lang, TR, TR_PATTERNS, NOUNS };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.I18N = api;
})(typeof window !== "undefined" ? window : globalThis);
