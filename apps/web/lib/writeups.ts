/** GetFoss's own app overviews. Apps listed here can be indexed by search engines and carry ads; others cannot (see the app page and sitemap). */

export interface Writeup {
  /** what the app does */
  about: string[];
  features: string[];
  who: string;
  /** first steps, in order */
  setup: string[];
  /** alternatives, and when they are the better choice */
  compare: string;
  /** ISO date the text was written or last checked against the project's documentation */
  reviewed: string;
}

/** Keyed by lower-case "owner/name". */
const WRITEUPS: Record<string, Writeup> = {
  "setups-works/naazhi": {
    about: [
      "Naazhi puts notes, to-dos, a journal, chat and a calendar into one account. It is built by Setups Works, the team that runs GetFoss, so read this as a first-party description.",
      "It runs as a hosted service on the web, with an Android app and desktop apps for macOS and Windows that share the same account and data. Its AI features are optional: you can swap the provider, connect your own account or switch them off and use Naazhi as a plain workspace."
    ],
    features: [
      "Journal with several timestamped entries a day, a calendar, voice entries and shared journals",
      "Notes as colour cards, with slash commands, attachments and version history",
      "To-do lists with priorities and repeats, plus board and calendar layouts",
      "Chat with folders and share links; AI replies can be saved as tasks",
      "One search box for everything, opened with Ctrl or ⌘ + K"
    ],
    who: "People who keep notes, tasks and a diary in separate apps and would like them side by side, and anyone who wants AI in a notes app to be a choice.",
    setup: [
      "Download the build for your device, or open the web app.",
      "Sign in with email, Google or a passkey. An account is needed because your data syncs through the hosted service.",
      "Review the AI setting first and turn it off if you do not want it.",
      "Compare the download with the .sha256 file in the release."
    ],
    compare: "Naazhi covers more ground than a notes-only app such as Memos, and needs less setup because it is hosted. If you want your notes kept only on your own server or device, Memos or SiYuan is a better fit. Naazhi has paid usage, so check its pricing page.",
    reviewed: "2026-12-25"
  },
  "nitheeshdr/ai-expense-tracker-app": {
    about: [
      "AI Expense Tracker is an Android app that turns the SMS alerts your bank sends into a record of your spending. It is made by the maintainer of GetFoss, so read this as a first-party description.",
      "Bank and UPI messages are read on the phone itself, and one-time passwords and promotions are ignored. Transactions are kept in a local database. The optional assistant is different: it sends questions to an online AI service, using a key you supply."
    ],
    features: [
      "Automatic entries from bank and UPI debit and credit messages",
      "Dashboard with daily and monthly totals, charts and top merchants",
      "Monthly and category budgets, savings goals and subscription detection",
      "Home-screen widget and quick add actions in notifications",
      "Light and dark themes"
    ],
    who: "People in India who pay mostly by UPI or card and want a budget without typing in every purchase.",
    setup: [
      "Download the APK and allow the install for your browser.",
      "Grant SMS access during setup if you want automatic entries. It is a sensitive permission, and you can revoke it in Android’s settings.",
      "Set a monthly budget and correct any wrong categories.",
      "Add a Groq API key only if you want the assistant."
    ],
    compare: "Manual budgeting apps ask for no SMS permission but need daily effort. This app saves that effort and depends on your bank’s message format, so some transactions can be missed. It is Android only, and its project lists Google Mobile Ads among its components.",
    reviewed: "2026-12-25"
  },
  "nitheeshdr/openwidget-ai": {
    about: [
      "OpenWidget AI is an Android app that builds home-screen widgets from a written description. Type what you want, such as a countdown with a checklist, and it creates one. It is made by the maintainer of GetFoss, so read this as a first-party description.",
      "Widgets are stored as structured data and drawn with the app’s own components. The AI fills in a template and does not write code that runs on your phone."
    ],
    features: [
      "Widgets made from a plain-language description",
      "Free templates that need no AI call",
      "Pin any widget to the Android home screen",
      "Built-in chat assistant",
      "Works without a login; you can bring your own OpenAI, Anthropic or Groq key"
    ],
    who: "Android users who want a small custom widget without learning a widget editor.",
    setup: [
      "Download the APK and allow the install for your browser.",
      "Start with a template to see how widgets behave.",
      "Describe your own widget, then pin it to the home screen.",
      "Check the “Share anonymous usage” switch in Settings, which controls crash reports and analytics."
    ],
    compare: "Classic widget makers give exact control over every element and work offline. OpenWidget AI is quicker to start with but needs a connection to generate new designs. It has a free plan and paid options, and heavy use needs a subscription or your own API key.",
    reviewed: "2026-12-25"
  },
  "immich-app/immich": {
    about: [
      "Immich is a photo and video library that you host yourself. A phone app backs up your camera roll to your own server, and you browse the collection in the app or in a web browser.",
      "The download on this page is the phone app. It is of no use alone: you need an Immich server running on a home computer, a NAS or a rented machine."
    ],
    features: [
      "Backup from the phone, with a choice of albums",
      "Duplicate detection when uploading",
      "Several users on one server, with shared albums",
      "Support for RAW formats and EXIF details, including a map",
      "Web and mobile access to the same library"
    ],
    who: "Households that want a shared photo library on their own hardware and are ready to look after a small server.",
    setup: [
      "Install the server first, following the guide on immich.app.",
      "Create the admin account in the browser, then add family members.",
      "Install the phone app and enter your server’s address.",
      "Set up a separate backup of the server. The project itself tells users to follow the 3-2-1 rule."
    ],
    compare: "It is the closest open-source match to Google Photos in everyday use. The difference is responsibility: with Google the storage and backups are handled for you, and with Immich they are yours. For viewing photos already on your phone, a simple gallery app is enough.",
    reviewed: "2026-12-25"
  },
  "rustdesk/rustdesk": {
    about: [
      "RustDesk lets you see and control another computer over the internet or a local network. You install it on both devices, share an ID and a password, and connect.",
      "It works out of the box through the project’s public servers. You can also run your own relay server, so that connections are set up through a machine you control."
    ],
    features: [
      "Remote control between Windows, macOS, Linux and Android",
      "No account needed for a basic connection",
      "Option to host your own ID and relay server",
      "File transfer between the two computers",
      "Available on F-Droid and Flathub as well as GitHub"
    ],
    who: "People who help family with computer problems, and small teams that want remote support without a per-seat licence.",
    setup: [
      "Install RustDesk on both devices.",
      "On the computer to be controlled, read out the ID and one-time password.",
      "On macOS, allow screen recording and accessibility access when asked.",
      "For unattended access, set a strong permanent password."
    ],
    compare: "It does the same job as TeamViewer and AnyDesk, and adds the option of self-hosting. For control over a home network only, the remote desktop built into Windows may be enough. Never give an ID and password to someone who contacted you first: remote-access tools are common in support scams.",
    reviewed: "2026-12-25"
  },
  "genymobile/scrcpy": {
    about: [
      "scrcpy shows your Android phone’s screen on a computer and lets you control it with the mouse and keyboard. It connects by USB or over the network.",
      "Nothing stays installed on the phone, and it needs no root access and no account. It is a command-line program: you start it from a terminal, though the window that opens needs no commands."
    ],
    features: [
      "Low-delay mirroring of video, plus audio on Android 11 and later",
      "Screen recording to a file",
      "Copy and paste in both directions",
      "Mirroring with the phone’s own screen off",
      "Camera mirroring on Android 12 and later"
    ],
    who: "Developers testing apps, people recording tutorials, and anyone who would rather type phone messages on a real keyboard.",
    setup: [
      "Turn on USB debugging in Android’s developer options.",
      "Unzip the download and connect the phone by USB.",
      "Run scrcpy and accept the debugging prompt on the phone.",
      "On some phones, Xiaomi models in particular, also enable “USB debugging (Security Settings)” and restart."
    ],
    compare: "Phone makers’ own tools, such as Samsung’s link to Windows, are easier but tied to certain devices. scrcpy works with almost any phone from Android 5.0 on. The project warns that its GitHub page is the only official source, so avoid sites that use its name. Turn USB debugging off when you finish.",
    reviewed: "2026-12-25"
  },
  "microsoft/powertoys": {
    about: [
      "PowerToys is Microsoft’s collection of small utilities for Windows. Each one adds something the system lacks, such as a better window layout tool or a quick way to rename many files.",
      "There are more than 30 tools in one settings window. You can turn each on or off, so it is reasonable to use two and ignore the rest."
    ],
    features: [
      "FancyZones: arrange windows in custom layouts",
      "PowerRename and Image Resizer: change many files at once",
      "Text Extractor: copy text from anything on screen",
      "Keyboard Manager: remap keys and shortcuts",
      "Command Palette, Color Picker, Always on Top and more"
    ],
    who: "Windows users who work with many windows or files and want shortcuts without installing a separate program for each.",
    setup: [
      "Most PCs need the x64 per-user installer; choose arm64 only for Windows on Arm.",
      "Open the settings window and switch off the tools you do not need.",
      "Learn one shortcut at a time, starting with FancyZones or Text Extractor.",
      "It is also available from the Microsoft Store and WinGet."
    ],
    compare: "Separate programs exist for most of these jobs, and some go deeper: AutoHotkey, for example, can automate far more than Keyboard Manager. PowerToys wins on convenience, with one installer and one place for settings.",
    reviewed: "2026-12-25"
  },
  "microsoft/terminal": {
    about: [
      "Windows Terminal is Microsoft’s modern window for command-line programs. It hosts PowerShell, Command Prompt and Linux shells from WSL in tabs, replacing the old console window.",
      "The same repository also holds the source of the classic console host, which is why it covers more than one program. The Terminal needs Windows 10 version 2004 or later."
    ],
    features: [
      "Tabs and split panes",
      "A profile for each shell, with its own colours and font",
      "Good support for Unicode text and emoji",
      "Settings in a window or in a JSON file",
      "A preview edition for trying new features early"
    ],
    who: "Anyone on Windows who uses a command line more than occasionally, especially with WSL.",
    setup: [
      "Check first whether you already have it: it is included with Windows 11.",
      "The project recommends the Microsoft Store version, because it updates itself.",
      "If you cannot use the Store, take the .msixbundle file from the release.",
      "Pick your default shell under Settings, Startup."
    ],
    compare: "Alacritty is lighter but has no tabs and is configured only through a file. Windows Terminal is the more practical default for most people. Note that it is a window for shells and not a shell: PowerShell 7 is a separate download.",
    reviewed: "2026-12-25"
  },
  "ventoy/ventoy": {
    about: [
      "Ventoy makes a USB stick that can start many different operating system installers. You prepare the stick once, then copy ISO files onto it like any other files.",
      "When a computer starts from the stick, Ventoy shows a menu of those files. There is no need to write the stick again each time you want another system."
    ],
    features: [
      "Many ISO, WIM, IMG and VHD files on one stick",
      "Works with older BIOS and with UEFI computers",
      "Support for UEFI Secure Boot",
      "Files larger than 4 GB",
      "Persistence and automatic installation for supported systems"
    ],
    who: "People who install or repair computers often, and anyone who likes to try several Linux distributions.",
    setup: [
      "Copy anything important off the stick: installing Ventoy erases it.",
      "Run Ventoy2Disk, select the right drive and check its size before you confirm.",
      "Copy your ISO files onto the stick.",
      "Start the computer from USB. With Secure Boot on, follow the one-time key enrolment on screen."
    ],
    compare: "Rufus and balenaEtcher write one image at a time, which is simpler for a single install. Ventoy is better when you need several. A few unusual images do not start from it, and in that case writing the image directly is the fallback.",
    reviewed: "2026-12-25"
  },
  "alacritty/alacritty": {
    about: [
      "Alacritty is a terminal emulator that uses the graphics card to draw text. It aims to be fast and to stay simple, leaving other jobs to other programs.",
      "It has no tabs, no split panes and no settings window. That is a deliberate choice: the project expects you to use a window manager or a tool such as tmux for those. It calls itself beta software, although many people use it daily."
    ],
    features: [
      "Fast drawing with OpenGL",
      "Runs on Linux, BSD, macOS and Windows",
      "Vi mode for moving and selecting with the keyboard",
      "Search in the scrollback",
      "All settings in one TOML file"
    ],
    who: "Developers who live in a terminal and already use tmux, Zellij or a tiling window manager.",
    setup: [
      "You need OpenGL ES 2.0, and on Windows version 1809 or later.",
      "On Linux, install it from your distribution’s packages.",
      "Create alacritty.toml yourself, because the program does not make one. On Windows it goes in %APPDATA%\\alacritty.",
      "Set a font and colours first."
    ],
    compare: "Windows Terminal, GNOME Terminal and iTerm2 offer tabs and settings screens and suit most people better. Kitty and WezTerm are also drawn by the graphics card but build in more features. Choose Alacritty if you want less in the terminal, not more.",
    reviewed: "2026-12-25"
  },
  "marktext/marktext": {
    about: [
      "MarkText is a desktop editor for Markdown. It shows formatted text as you type, so headings, lists and tables look finished without a separate preview pane.",
      "Files stay as ordinary .md files on your disk. There is no account and no private format, so you can open the same documents in any other editor."
    ],
    features: [
      "Live formatting while you write",
      "CommonMark and GitHub-style Markdown, including tables and task lists",
      "Math formulas and front matter",
      "Export to HTML and PDF",
      "Focus, typewriter and source-code modes, with several themes"
    ],
    who: "Writers, students and developers who keep documents as Markdown files and want a calm place to edit them.",
    setup: [
      "Pick the file for your processor; on a Mac, arm64 is for Apple silicon.",
      "On macOS you need version 13 or later.",
      "Open a folder to see its files in the sidebar.",
      "Turn on autosave in the preferences if you want it."
    ],
    compare: "Typora has a similar feel but is paid and closed source. VS Code handles Markdown too, with a side-by-side preview and far more tools around it. If you want links between notes or a database of them, SiYuan or a similar notes app fits better than a file editor.",
    reviewed: "2026-12-25"
  },
  "tw93/pake": {
    about: [
      "Pake turns a website into a small desktop app. It wraps the page in its own window using the web view your system already has, so the result is far smaller than an Electron app.",
      "The project’s releases also contain ready-made apps for popular sites. That means the download button here leads to one of those packaged sites, not to Pake itself. The tool is installed from the command line."
    ],
    features: [
      "One command to package a website",
      "Installers usually below 10 MB, according to the project",
      "Custom icon, window size and shortcuts",
      "Works on macOS, Windows and Linux",
      "Online building if you do not want to set up tools"
    ],
    who: "People who keep the same web app open all day and want it in its own window, and developers comfortable with a terminal.",
    setup: [
      "Install the command-line tool with pnpm install -g pake-cli.",
      "Run pake with the address of the site and a name.",
      "The first build takes longer, because it downloads what it needs.",
      "If you only want one of the ready-made apps, choose it by name on the release page."
    ],
    compare: "Chrome, Edge and Safari can also install a site as an app, with no extra software, and that is enough for many people. Pake gives you a real installer and more control over the window. A packaged site still belongs to its owner, and you still sign in to it, so only use builds you trust.",
    reviewed: "2026-12-25"
  },
  "powershell/powershell": {
    about: [
      "PowerShell is a command line and scripting language from Microsoft that runs on Windows, macOS and Linux. Its commands pass along structured objects instead of plain text, which makes results easier to filter and reuse.",
      "This is PowerShell 7, which is separate from the Windows PowerShell 5.1 that comes with Windows. Both can be installed together, and changes made here are not carried back to 5.1."
    ],
    features: [
      "The same shell on three operating systems",
      "Built-in handling of JSON, CSV and XML",
      "Commands for calling REST APIs",
      "A large collection of modules for cloud and system administration",
      "Scripts that can replace long manual tasks"
    ],
    who: "System administrators, developers and anyone who automates work on Windows or across several systems.",
    setup: [
      "Pick the package for your system and processor.",
      "Start it with pwsh, not powershell, which opens the old version.",
      "Test your existing scripts, since a few older modules need 5.1.",
      "Update with the same method you used to install."
    ],
    compare: "Bash is the usual choice on Linux and is better for short text-based commands. Python suits larger programs. PowerShell is strongest where the task is administration, above all on Windows and Microsoft’s cloud services.",
    reviewed: "2026-12-25"
  },
  "usememos/memos": {
    about: [
      "Memos is a notes app that you run on your own server. You write short entries in Markdown and they appear in a timeline, a little like a private social feed.",
      "It stays small on purpose. Tags connect related notes, and each entry can be private, shared with other users of the server or published on the web."
    ],
    features: [
      "Quick entries with Markdown",
      "A timeline to look back through by day",
      "Tags for grouping",
      "Private, shared and public entries",
      "Web clipper for Chrome and Firefox, and an API"
    ],
    who: "People who want to jot things down quickly and keep the record on their own machine.",
    setup: [
      "With Docker, one command from the project’s README starts it on port 5230.",
      "Open it in the browser and create the first account.",
      "Everything is kept in one folder, ~/.memos in the standard setup. Back that folder up.",
      "Put it behind HTTPS before you reach it from outside your home."
    ],
    compare: "It replaces quick-note tools such as Google Keep more than large ones such as Notion. For long, linked documents or databases, SiYuan does more. If you do not want to run a server at all, choose a notes app that stores files on your device.",
    reviewed: "2026-12-25"
  },
  "louislam/uptime-kuma": {
    about: [
      "Uptime Kuma checks whether your websites and services are working and tells you when one goes down. You host it yourself and manage it from a web page.",
      "It can watch much more than websites, including open ports, DNS records and Docker containers. You can also publish a status page to show visitors what is working."
    ],
    features: [
      "Checks for HTTP, TCP, ping, DNS, keywords and more",
      "Alerts through email, Telegram, Discord, Slack and over 90 other services",
      "Checks as often as every 20 seconds",
      "Public status pages, with your own domain if you like",
      "Certificate details and two-factor sign-in"
    ],
    who: "Anyone who runs a website, a home server or a handful of services and wants to hear about a failure before users do.",
    setup: [
      "Use Docker Compose with the file from the project’s README, then open port 3001.",
      "Create the admin account at once.",
      "Add a monitor and send a test alert.",
      "Keep its data on a local disk: network file systems such as NFS are not supported."
    ],
    compare: "Hosted services such as UptimeRobot check from outside your network, which Uptime Kuma cannot do if it runs on the machine it watches. Install it on a different host for that reason. Grafana and Prometheus go deeper but take much longer to set up. The project warns that uptimekuma.co is not its site.",
    reviewed: "2026-12-25"
  },
  "coollabsio/coolify": {
    about: [
      "Coolify is a control panel for deploying websites, databases and other services on your own servers. It connects to a server over SSH and handles builds, domains and certificates.",
      "The idea is to give you the comfort of a hosting platform on hardware you choose, from a rented server to an old laptop. The configuration stays on your servers, so running apps keep going if you stop using Coolify."
    ],
    features: [
      "Deploys from GitHub, GitLab, Bitbucket, Gitea or a Docker image",
      "Automatic HTTPS and custom domains",
      "Databases such as PostgreSQL, MongoDB and Redis",
      "Hundreds of ready-made services",
      "Scheduled backups, logs and notifications"
    ],
    who: "Developers and small teams who are paying for several hosted apps and are willing to manage a server.",
    setup: [
      "Start with a fresh Linux server that meets the documented requirements.",
      "Read the install script before you run it: it runs with full rights on the server.",
      "Create the admin account immediately after installing.",
      "Connect your Git provider, deploy a small app and set up backups."
    ],
    compare: "Vercel, Netlify and Heroku look after the servers for you and cost more as you grow. Coolify moves that cost into your own time: updates, security and backups are your job. Dokku is a lighter option if you are happy working from a terminal.",
    reviewed: "2026-12-25"
  },
  "go-gitea/gitea": {
    about: [
      "Gitea is a self-hosted home for Git repositories. It offers the things teams expect from GitHub, such as pull requests and issues, on a server you run.",
      "It is written in Go and is light enough for a small server. It works on Linux, macOS, Windows and FreeBSD, on both ordinary and ARM processors."
    ],
    features: [
      "Git hosting with code review",
      "Issues, project boards and a wiki",
      "Package registry",
      "Built-in automation that can reuse GitHub Actions",
      "Teams and permissions"
    ],
    who: "Teams that must keep code on their own servers, and hobbyists who want private hosting at home.",
    setup: [
      "Try demo.gitea.com before you install anything.",
      "Run the official container image, or the single program for your system.",
      "Choose a database during setup and turn off open registration if the server is private.",
      "Back up both the repositories and the database."
    ],
    compare: "GitLab has more built in and needs a much larger server. Forgejo began as a fork of Gitea and is run by a non-profit community, so compare how each is governed. For public open-source work, GitHub still has the larger audience.",
    reviewed: "2026-12-25"
  },
  "siyuan-note/siyuan": {
    about: [
      "SiYuan is a personal knowledge base that works on your own device. Every paragraph is a block that you can link to, quote or search, so notes can be connected in detail.",
      "You see formatted text while you write. Data is stored locally, and there are apps for desktop and mobile as well as a Docker version for a server."
    ],
    features: [
      "Links in both directions, down to a single paragraph",
      "Database tables inside notes",
      "Flashcards with spaced repetition",
      "PDF notes, formulas and diagrams",
      "Export to Markdown, PDF, Word and HTML"
    ],
    who: "Students, researchers and writers with a growing collection of notes that refer to each other.",
    setup: [
      "Install the desktop app and choose a folder for the workspace.",
      "Do not put that folder in a cloud drive such as Dropbox or OneDrive, which can damage the data.",
      "Read the built-in user guide, since blocks take a little getting used to.",
      "Export a copy now and then as a backup."
    ],
    compare: "Obsidian keeps plain Markdown files but is closed source. Logseq is open source and built around outlines. SiYuan uses its own file format with export to Markdown. Most features are free, and some, such as its cloud sync, are paid.",
    reviewed: "2026-12-25"
  },
  "utmapp/utm": {
    about: [
      "UTM runs other operating systems on a Mac, iPhone or iPad. It puts a clear interface on top of QEMU, a well-known emulator, so you can create a virtual machine without typing commands.",
      "On a Mac it can use hardware virtualization, which is fast when the guest system matches the Mac’s processor. Emulating a different processor also works, but far more slowly."
    ],
    features: [
      "Windows and Linux guests on a Mac",
      "macOS guests on supported Macs",
      "Emulation of more than 30 processors",
      "Create and manage machines on the device itself",
      "UTM SE, a slower edition for iPhone and iPad"
    ],
    who: "Mac users who need Linux or Windows now and then, students, and people who enjoy old systems.",
    setup: [
      "On a Mac, download the .dmg, or buy the same app from the App Store to support the project.",
      "On Apple silicon, choose ARM versions of the guest system for good speed.",
      "Use Virtualize where possible and Emulate only when you must.",
      "On iPhone and iPad, UTM SE from the App Store is the simple route."
    ],
    compare: "Parallels Desktop is quicker for Windows with graphics-heavy programs, and it is paid. VirtualBox is free and familiar on Intel computers. UTM is the easiest free start on Apple silicon, but it is not a good choice for games.",
    reviewed: "2026-12-25"
  },
  "librechat-ai/librechat": {
    about: [
      "LibreChat is a chat website for AI models that you host yourself. One interface connects to many providers, so you can switch between models without switching sites.",
      "It does not include a model. You add API keys for the services you use, or connect it to a model running on your own computer with a tool such as Ollama."
    ],
    features: [
      "Works with OpenAI, Anthropic, Google, Azure, AWS Bedrock and others",
      "Support for any OpenAI-compatible service and for local models",
      "Agents with tools and file search",
      "Several users with their own accounts",
      "Projects for grouping chats with shared files"
    ],
    who: "Teams that want one shared AI workspace, and individuals who use several providers and prefer to pay per use.",
    setup: [
      "Install it with Docker, following the project’s documentation.",
      "Copy the example settings file and add at least one API key.",
      "Create your account, then close registration if the server is only for you.",
      "Set spending limits with each provider before you invite others."
    ],
    compare: "ChatGPT and similar services need no setup and include their own model. Open WebUI is a close open-source alternative that many people pair with local models. With LibreChat your chat history is on your server, but your messages still go to whichever provider you connect.",
    reviewed: "2026-12-25"
  },
  "reactive-resume/reactive-resume": {
    about: [
      "Reactive Resume is a résumé builder that runs in the browser. You fill in sections, see the page change as you type and download a PDF.",
      "It is free, with no ads, no tracking and no paid tier, according to the project. You can use the public site or run your own copy, which keeps your personal details on your server."
    ],
    features: [
      "Many templates, with a filter for ones that hiring software reads well",
      "Drag-and-drop sections, custom fonts and colours",
      "Checks for readability and matching keywords",
      "Cover letters and a tracker for job applications",
      "Optional AI help through a provider you connect"
    ],
    who: "Job seekers who want a clean résumé without paying to download it.",
    setup: [
      "Open the project’s website, or install it with Docker.",
      "Choose a template with a simple one-column layout if you apply through online forms.",
      "Import an existing résumé or start from a blank one.",
      "Export the PDF and read it once more before you send it."
    ],
    compare: "Canva has more decorative designs, but complex layouts can confuse hiring software. A word processor also works if you are happy to manage the layout. Many résumé sites charge at the download step, which this one does not.",
    reviewed: "2026-12-25"
  },
  "appwrite/appwrite": {
    about: [
      "Appwrite gives app developers a ready-made backend: user accounts, a database, file storage and server functions. You call it from your web or mobile app and do not build those parts yourself.",
      "It can be used as a managed cloud service or installed on your own server with Docker."
    ],
    features: [
      "Sign-in by email, SMS, OAuth and magic link",
      "Databases with access rules",
      "File storage with image resizing",
      "Functions that run your own code",
      "Messaging, live updates and website hosting"
    ],
    who: "Developers building a web or mobile app who want to spend their time on the product and not on login screens.",
    setup: [
      "Try the cloud version’s free plan to learn how it works.",
      "To host it yourself, run the installer from the README on a machine with Docker.",
      "Set permissions on every collection and bucket before launch.",
      "Read the upgrade notes before moving to a new version."
    ],
    compare: "Firebase is the best-known alternative and is run only by Google. Supabase is also open source and is built around PostgreSQL and SQL. PocketBase is much smaller and suits a hobby project. Choose by how you like to work with data.",
    reviewed: "2026-12-25"
  },
  "tooljet/tooljet": {
    about: [
      "ToolJet is a builder for internal tools, such as an admin panel or a stock dashboard. You drag components onto a page and connect them to your database or an API.",
      "It can be hosted on your own server or used as a cloud service. The community edition is open source, and some features belong to paid plans."
    ],
    features: [
      "Visual builder with tables, forms and charts",
      "Connections to many databases, APIs and online services",
      "A built-in database for small jobs",
      "JavaScript and Python for custom steps",
      "Several people can edit an app together"
    ],
    who: "Company teams that need a working screen on top of existing data and have little time for front-end work.",
    setup: [
      "Try the single Docker command in the README on your own computer.",
      "Connect a test database first, not the live one.",
      "Use a database account with only the rights the tool needs.",
      "For real use, follow the deployment guide and choose the LTS version."
    ],
    compare: "Retool is the best-known commercial option. Appsmith and Budibase are open-source tools with the same purpose, so try the same small app in two of them. For a public product with its own design, ordinary code is the better choice.",
    reviewed: "2026-12-25"
  },
  "2dust/v2rayn": {
    about: [
      "v2rayN is a desktop program for managing proxy connections on Windows, macOS and Linux. It gives a window and menus to network engines such as Xray and sing-box, which otherwise run from configuration files.",
      "The app is only a client. It does not come with a server, an account or a subscription, so you need connection details from your own server, your employer or a provider you trust."
    ],
    features: [
      "Keeps several server profiles and tests their speed",
      "Rules that decide which sites use the proxy",
      "System proxy and TUN modes",
      "Import from links and subscriptions",
      "GPG-signed release files"
    ],
    who: "People who run their own proxy server or use one supplied by a workplace or provider, and want to control it from a desktop.",
    setup: [
      "Choose the file for your system and processor.",
      "Check the GPG signature using the instructions in the README.",
      "Import the connection details you were given and select a server.",
      "Turn the system proxy off before you quit, if web pages stop loading afterwards."
    ],
    compare: "For a straightforward private connection, a VPN app such as Mullvad VPN takes far less setup. Throne and Clash Verge Rev do a similar job to v2rayN with other engines. Whoever runs the server can see where your traffic goes, so choose it with care. Rules on proxies and VPNs differ by country and by workplace: check the ones that apply to you.",
    reviewed: "2026-12-25"
  },
  "2dust/v2rayng": {
    about: [
      "v2rayNG is an Android client for proxy servers that use the Xray and V2Ray engines. It uses Android’s VPN feature to send traffic from your apps through a server that you choose.",
      "The app is only a client. It does not come with a server, an account or a subscription, so you need connection details from your own server, your employer or a provider you trust."
    ],
    features: [
      "Works with VMess, VLESS, Shadowsocks, Trojan and SOCKS",
      "Choose which apps use the connection",
      "Routing rules by site and region",
      "Import by QR code, link or subscription",
      "Based on the open-source Xray core"
    ],
    who: "Android users who already have a compatible server, for example one they run themselves.",
    setup: [
      "Most phones need the arm64-v8a file; the universal file works everywhere. x86_64 is for emulators.",
      "Add your server by scanning its QR code or pasting its link.",
      "Accept Android’s VPN prompt when you connect.",
      "Open a site that shows your IP address to confirm that it works."
    ],
    compare: "WireGuard’s own app is simpler if your server supports that protocol. Mullvad VPN includes the servers for a fee. v2rayNG suits people who need these specific protocols and do not mind the extra settings. Whoever runs the server can see where your traffic goes, so choose it with care. Rules on proxies and VPNs differ by country and by workplace: check the ones that apply to you.",
    reviewed: "2026-12-25"
  },
  "clash-verge-rev/clash-verge-rev": {
    about: [
      "Clash Verge Rev is a desktop program for managing network proxies on Windows, macOS and Linux. It is a graphical front end for the Mihomo engine, also known as Clash Meta, and continues the earlier Clash Verge project.",
      "The app is only a client. It does not come with a server, an account or a subscription, so you need connection details from your own server, your employer or a provider you trust. The project’s page carries adverts for paid services; GetFoss does not recommend any of them."
    ],
    features: [
      "Rules that send each site or app through a different route",
      "Several configuration profiles",
      "System proxy and TUN modes",
      "A live list of connections",
      "Light and dark themes"
    ],
    who: "People who manage more than one connection and need detailed rules, such as sending only work traffic through a company proxy.",
    setup: [
      "Take the stable release; the AutoBuild version is for testing.",
      "Pick x64 for most PCs, and the Apple silicon build for newer Macs.",
      "Import a profile from a source you trust, because a profile controls where your traffic goes.",
      "Start in rule mode and watch the connection list to see what it does."
    ],
    compare: "It is more flexible than a normal VPN app and harder to learn. v2rayN and Throne are close alternatives. If you only want to protect a laptop on public Wi-Fi, a WireGuard-based VPN is a simpler answer. Whoever runs the server can see where your traffic goes, so choose it with care. Rules on proxies and VPNs differ by country and by workplace: check the ones that apply to you.",
    reviewed: "2026-12-25"
  },
  "throneproj/throne": {
    about: [
      "Throne is a desktop proxy client for Windows, macOS and Linux, powered by the sing-box engine. It manages connection profiles and decides which traffic goes through them.",
      "The app is only a client. It does not come with a server, an account or a subscription, so you need connection details from your own server, your employer or a provider you trust."
    ],
    features: [
      "Wide protocol support, including Shadowsocks, WireGuard and SSH",
      "Routing profiles based on rules",
      "System proxy or TUN mode",
      "Runs without a window, as a service or in a container",
      "Installers and portable versions"
    ],
    who: "Experienced users who work with several protocols and want one client for all of them.",
    setup: [
      "Download the installer or portable ZIP for your system.",
      "On macOS the app is not signed. The README explains the extra step, and its Homebrew package does it for you.",
      "Add a profile and test it in system proxy mode.",
      "Use TUN mode only if some programs ignore the system proxy."
    ],
    compare: "v2rayN and Clash Verge Rev are the nearest alternatives, and the choice mostly depends on which engine your configuration was written for. For a single WireGuard connection, the official WireGuard app is easier. Whoever runs the server can see where your traffic goes, so choose it with care. Rules on proxies and VPNs differ by country and by workplace: check the ones that apply to you.",
    reviewed: "2026-12-25"
  },
  "v2raya/v2raya": {
    about: [
      "v2rayA is a proxy client that you control from a web browser. It runs in the background as a service, which makes it useful on a router or a home server as well as on a normal computer.",
      "The app is only a client. It does not come with a server, an account or a subscription, so you need connection details from your own server, your employer or a provider you trust."
    ],
    features: [
      "Browser-based control panel",
      "Transparent proxy for a whole device or network",
      "Support for common protocols, including WireGuard and Shadowsocks",
      "Groups that pick the server with the lowest delay",
      "Packages for Linux, Windows and macOS"
    ],
    who: "People who want one connection to serve a whole home network, and Linux users who prefer a web page to a desktop app.",
    setup: [
      "On Debian or Ubuntu, use the project’s package source so that updates arrive normally.",
      "Start the service, open the control panel and set a password.",
      "Import your server and connect.",
      "Transparent mode on Linux needs root. Try the simple proxy mode first."
    ],
    compare: "Desktop clients such as v2rayN are easier on a single computer. On a router, the WireGuard support built into OpenWrt is lighter if your server offers it. Do not open the control panel to the internet. Whoever runs the server can see where your traffic goes, so choose it with care. Rules on proxies and VPNs differ by country and by workplace: check the ones that apply to you.",
    reviewed: "2026-12-25"
  },
  "outlinefoundation/outline-apps": {
    about: [
      "Outline is a pair of apps for running a small private VPN-style service. Outline Manager sets up a server, and Outline Client connects to it. The download on this page is the client.",
      "The system is built on Shadowsocks. One person creates a server on a cloud provider and hands out access keys, and everyone else needs only the client and a key."
    ],
    features: [
      "Guided server setup in Outline Manager",
      "Separate access keys that can be withdrawn",
      "Client apps for Windows, macOS, Linux, Android and iOS",
      "Works with any Shadowsocks server",
      "No configuration files for people who only connect"
    ],
    who: "Newsrooms, small organisations and families where one person can look after a server for the others.",
    setup: [
      "The person running the server installs Outline Manager and follows its steps. The cloud server usually costs money.",
      "Create one key per person and send it privately.",
      "Others install the client and paste the key.",
      "Keep the Manager’s access details safe: they control the server."
    ],
    compare: "A commercial VPN needs no server but asks you to trust a company. WireGuard is faster to run for people who are comfortable with configuration files. Outline protects traffic up to your server and does not make you anonymous. Whoever runs the server can see where your traffic goes, so choose it with care. Rules on proxies and VPNs differ by country and by workplace: check the ones that apply to you.",
    reviewed: "2026-12-25"
  },
  "mullvad/mullvadvpn-app": {
    about: [
      "This is the official app for Mullvad VPN, a paid service. The app is open source, so anyone can read how it works, but you need a Mullvad account with time on it to connect.",
      "It uses the WireGuard protocol. The download on this page is the Android version; the project also publishes builds for Windows, macOS, Linux and iOS."
    ],
    features: [
      "WireGuard connections",
      "Multihop, which routes through two servers",
      "Tunnels designed to resist future quantum computers",
      "DAITA, a defence against traffic analysis",
      "Ways to connect on networks that block VPNs"
    ],
    who: "People who want a ready-made VPN from a company that publishes its app’s code.",
    setup: [
      "Install the app from GitHub, Google Play or F-Droid.",
      "Create or enter an account number on Mullvad’s website or in the app.",
      "Accept Android’s VPN prompt and choose a location.",
      "The project explains how to verify its signing keys if you use the GitHub file."
    ],
    compare: "Proton VPN also has open-source apps and offers a free plan. Running your own WireGuard server costs little but gives you only one location. A VPN hides your traffic from the local network and moves your trust to the provider. It does not make you anonymous. Rules on VPNs differ by country.",
    reviewed: "2026-12-25"
  },
  "nymtech/nym-vpn-client": {
    about: [
      "NymVPN is a VPN client that sends traffic through a network of independent operators instead of one company’s servers. It is written in Rust, and the service behind it is paid.",
      "It has two modes. The fast mode uses two hops for everyday browsing. The mixnet mode uses five hops and hides timing patterns, which gives stronger privacy and noticeably slower connections."
    ],
    features: [
      "Choice of fast and mixnet modes",
      "No single operator sees both you and your destination",
      "Payment designed to be separate from usage",
      "Cover traffic in mixnet mode",
      "Open-source client for several systems"
    ],
    who: "People with a real need to hide who they talk to, and not only what they say.",
    setup: [
      "Install the build for your device.",
      "Get access through the project’s website.",
      "Use fast mode for normal browsing and streaming.",
      "Switch to mixnet mode for messages or email, where delay matters less."
    ],
    compare: "Mullvad VPN is simpler and faster but has one operator. Tor Browser is free and well studied, and protects only what you do inside that browser. No tool makes you fully anonymous if you sign in to personal accounts. Rules on VPNs differ by country.",
    reviewed: "2026-12-25"
  },
  "celzero/rethink-app": {
    about: [
      "Rethink is a firewall and DNS tool for Android that also works with VPN tunnels. It shows which apps connect to the internet and lets you block the ones that should not.",
      "It uses Android’s VPN feature to watch traffic on the phone, so root is not needed. For the same reason, it cannot run beside another VPN app."
    ],
    features: [
      "Block internet access per app",
      "Log of connections and DNS requests",
      "Encrypted DNS with optional blocklists",
      "WireGuard, SOCKS5 and HTTP proxy support",
      "Different apps can use different tunnels"
    ],
    who: "Android users who are curious about what their apps do in the background and want to limit it.",
    setup: [
      "Install it from F-Droid, Google Play or GitHub. Copies from different sources are signed differently, so stay with one.",
      "Accept the VPN prompt; the filtering happens on the phone.",
      "Watch the log for a day before you block anything.",
      "If an app stops working, look for its blocked connections in the log."
    ],
    compare: "NetGuard is a simpler firewall. Changing Android’s Private DNS setting blocks many unwanted domains with no app at all, but not per app. Rethink combines both and takes more time to learn. Its DNS filter cannot remove every advert or tracker.",
    reviewed: "2026-12-25"
  },
  "txthinking/brook": {
    about: [
      "Brook is a network tool for creating proxy connections between a device and a server. It has a command-line program for the server and apps for phones and computers.",
      "You need both halves: Brook on a server that you control, and the app on your device. No server is included in the download."
    ],
    features: [
      "Server and client in one project",
      "Apps for Android, iOS, Windows, macOS and Linux",
      "Can run on OpenWrt routers",
      "Scripts to change how traffic is handled",
      "Links for sharing connection settings"
    ],
    who: "Technically confident users who rent or own a server and like working from a terminal.",
    setup: [
      "Install Brook on the server with the steps in the README.",
      "Choose your own long password, and never copy the example one.",
      "Install the app on your device and add the server.",
      "Open only the port you need in the server’s firewall."
    ],
    compare: "WireGuard has had more independent review and is built into Linux, so it is the safer default for a private tunnel. Outline is easier when several people share one server. Brook’s strength is its scripting. Whoever runs the server can see where your traffic goes, so choose it with care. Rules on proxies and VPNs differ by country and by workplace: check the ones that apply to you.",
    reviewed: "2026-12-25"
  }
};

export const writeupOf = (fullName: string): Writeup | undefined => WRITEUPS[fullName.toLowerCase()];
