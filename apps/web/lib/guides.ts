/** Original, hand-written how-to articles. Picks are looked up in the catalog at render time; unlisted ones are skipped. */

export interface GuideSection {
  h: string;
  p?: string[];
  ul?: string[];
  code?: string;
}

export interface Guide {
  slug: string;
  title: string;
  description: string;
  /** ISO date the article was written or last reviewed */
  updated: string;
  intro: string;
  sections: GuideSection[];
  /** Catalog apps mentioned in the article, shown as cards under it */
  picks?: { repo: string; why: string }[];
}

export const GUIDES: Guide[] = [
  {
    slug: "install-android-apk-from-github",
    title: "How to install an Android APK from GitHub safely",
    description: "Step-by-step: pick the right APK for your phone, check it, allow the install and keep the app updated, without using the Play Store.",
    updated: "2026-12-12",
    intro: "Many good Android apps publish their builds only on GitHub. Installing one takes a minute, but the steps are different from the Play Store, and a few habits keep it safe.",
    sections: [
      {
        h: "1. Download from the project’s own release page",
        p: [
          "Open the app’s page on GetFoss and use the Download button. It links straight to the file in the project’s GitHub release, so you get the developer’s own build and not a re-upload from a third-party mirror.",
          "Avoid APK sites that re-host files. A repackaged APK can contain anything, and Android will install it the same way as the real one.",
        ],
      },
      {
        h: "2. Choose the right file",
        p: ["A release often lists several APKs. They are usually the same app built for different processors:"],
        ul: [
          "arm64-v8a: nearly every phone made since about 2017. If you are unsure, pick this one.",
          "armeabi-v7a: older 32-bit phones and some budget devices.",
          "x86 / x86_64: emulators and a few Chromebooks, rarely phones.",
          "universal: works everywhere but is bigger. A good choice when you don’t know your phone’s processor.",
        ],
      },
      {
        h: "3. Allow the install",
        p: [
          "Android blocks installs from outside the Play Store until you allow it for one app: your browser or file manager. When you open the APK, Android shows a prompt that leads to the setting. Turn it on for that app only, install, and turn it off again afterwards.",
        ],
      },
      {
        h: "4. Check the file before you install",
        p: [
          "If the release page shows a SHA-256 checksum, compare it with the file you downloaded (our checksum guide shows how). GetFoss app pages also show a malware-scan result for the file. A scan only catches known malware, so treat it as one signal and not a guarantee.",
          "Look at the permissions Android lists when it asks to install. A flashlight app that wants your contacts and SMS is a reason to stop.",
        ],
      },
      {
        h: "5. Keep it updated",
        p: [
          "Apps installed this way do not update on their own. Either check the GetFoss page for a new version now and then, or use an updater that watches GitHub releases. Updating over the old install keeps your data as long as both builds are signed by the same developer key. If Android refuses the update, that mismatch is why, and it is worth finding out before you uninstall.",
        ],
      },
    ],
    picks: [
      { repo: "TeamNewPipe/NewPipe", why: "A lightweight YouTube front-end that is distributed as a plain APK." },
      { repo: "yuliskov/SmartTube", why: "A YouTube client for Android TV boxes, installed from its release APK." },
      { repo: "2dust/v2rayNG", why: "A proxy client that ships separate APKs per processor type." },
    ],
  },
  {
    slug: "verify-download-checksum-sha256",
    title: "How to verify a download with a SHA-256 checksum",
    description: "What a checksum proves, what it doesn’t, and the exact commands to check a file on Windows, macOS and Linux.",
    updated: "2026-12-12",
    intro: "A checksum is a short fingerprint of a file. If the fingerprint of your download matches the one the developer published, the file is byte-for-byte the one they released.",
    sections: [
      {
        h: "What a checksum proves",
        p: [
          "It proves your copy was not damaged in transit and was not swapped for a different file, as long as you got the expected value from a place an attacker could not also change. A checksum copied from the same page and the same account as the download proves much less than one published separately, for example in a signed release note.",
          "It does not prove the software is safe. A malicious developer can publish a matching checksum for a malicious file. It only ties the file to what was published.",
        ],
      },
      {
        h: "Windows (PowerShell)",
        code: "Get-FileHash .\\installer.exe -Algorithm SHA256",
      },
      {
        h: "macOS",
        code: "shasum -a 256 ~/Downloads/app.dmg",
      },
      {
        h: "Linux",
        code: "sha256sum app.AppImage",
      },
      {
        h: "Compare the result",
        p: [
          "Compare the full string against the published one. Don’t eyeball the first few characters; a careful attacker can make the start match. Many projects also publish a file such as SHA256SUMS. On Linux you can check against it in one step:",
        ],
        code: "sha256sum -c SHA256SUMS --ignore-missing",
      },
      {
        h: "Signatures are stronger",
        p: [
          "Some projects sign releases with GPG or Sigstore. A valid signature shows the file came from the holder of the signing key, which a checksum alone cannot show. When a project offers one, use it.",
        ],
      },
    ],
  },
  {
    slug: "open-source-alternatives-to-popular-apps",
    title: "Open-source alternatives to popular apps (and what you give up)",
    description: "A practical list of free, open-source replacements for photo storage, remote desktop, notes, monitoring and more, with honest trade-offs.",
    updated: "2026-12-12",
    intro: "Swapping a paid or ad-supported app for an open-source one can save money and give you control of your data. It isn’t always a straight swap, so each pick below says what changes.",
    sections: [
      {
        h: "How to choose",
        ul: [
          "Check the last release date. An app that hasn’t shipped in two years may still work, but it won’t get security fixes.",
          "Look for the platform you need. Many projects build desktop apps first and mobile later, or the reverse.",
          "Decide whether you want to host it yourself. Self-hosted tools give you the most control, and they also make you the sysadmin.",
        ],
      },
      {
        h: "Where open source wins, and where it doesn’t",
        p: [
          "Open-source apps tend to beat commercial ones on privacy, price and the ability to leave: your data is usually in a plain, exportable format. They tend to lose on polish, bundled cloud storage and support. Plan for a few hours of setup the first time, especially for anything you host yourself.",
        ],
      },
    ],
    picks: [
      { repo: "immich-app/immich", why: "Replaces Google Photos or iCloud Photos for people who can run a small server. You give up Google’s managed hosting and some AI search polish." },
      { repo: "rustdesk/rustdesk", why: "Replaces TeamViewer and AnyDesk for remote support, with an option to run your own relay server." },
      { repo: "TriliumNext/Trilium", why: "A hierarchical note-taking app in the spirit of Notion and Evernote, with notes stored locally or on your own server." },
      { repo: "usememos/memos", why: "A quick-capture note service, similar to Google Keep. You host it yourself, so you look after the server and backups." },
      { repo: "louislam/uptime-kuma", why: "Replaces paid uptime-monitoring services for your own sites and servers." },
      { repo: "go-gitea/gitea", why: "A lightweight self-hosted Git service, a smaller alternative to hosting your code on a big platform." },
      { repo: "team-spotube/spotube", why: "A music client that plays from several sources. Library and playback depend on third-party services, so availability can change." },
    ],
  },
  {
    slug: "linux-package-formats-explained",
    title: "AppImage, deb, rpm, Flatpak and Snap: which Linux package should you download?",
    description: "A plain explanation of the five common Linux app formats, what each one is good at, and how to pick for your distribution.",
    updated: "2026-12-12",
    intro: "Linux apps arrive in several formats because Linux has several families of distributions. Here is what each one means and how to choose.",
    sections: [
      {
        h: "deb: Debian, Ubuntu, Linux Mint",
        p: ["A .deb file is installed with your system’s package manager and shares libraries with the rest of the system. It is the natural choice on Debian-family distributions."],
        code: "sudo apt install ./app.deb",
      },
      {
        h: "rpm: Fedora, RHEL, openSUSE",
        p: ["The same idea for the Red Hat and SUSE families."],
        code: "sudo dnf install ./app.rpm",
      },
      {
        h: "AppImage: any distribution, no install",
        p: ["An AppImage is a single file that carries what it needs. Make it executable and run it. Nothing is installed system-wide, and removing it means deleting the file. The trade-offs are that it does not update itself unless the project built that in, and it does not integrate with menus unless you add a launcher."],
        code: "chmod +x app.AppImage\n./app.AppImage",
      },
      {
        h: "Flatpak: sandboxed, via Flathub",
        p: ["Flatpak apps run in a sandbox with permissions you can review and change, and they update through the system. Good for desktop apps when you want isolation and consistent versions across distributions."],
        code: "flatpak install flathub org.example.App",
      },
      {
        h: "Snap: Ubuntu’s sandboxed format",
        p: ["Snap is similar in spirit to Flatpak and is strongest on Ubuntu. It also updates itself in the background, which some people like and others dislike."],
        code: "sudo snap install app",
      },
      {
        h: "A simple rule of thumb",
        ul: [
          "Use the native format (deb or rpm) when one exists for your distribution.",
          "Use Flatpak when you want a sandbox and automatic updates.",
          "Use AppImage when you just want to try something, or your distribution isn’t covered.",
        ],
      },
    ],
    picks: [
      { repo: "marktext/marktext", why: "A Markdown editor offered as AppImage, deb and other Linux builds." },
      { repo: "FreeCAD/FreeCAD", why: "A CAD application with an AppImage that runs on most distributions." },
    ],
  },
  {
    slug: "windows-smartscreen-and-macos-gatekeeper-warnings",
    title: "Why Windows and macOS warn about open-source apps, and what to do",
    description: "SmartScreen and Gatekeeper warnings are common for small open-source projects. Here is what they mean and how to decide whether to proceed.",
    updated: "2026-12-12",
    intro: "You download a small open-source tool and your computer says it is “unrecognized” or “from an unidentified developer.” That message is about trust signals, not a virus verdict.",
    sections: [
      {
        h: "Why the warning appears",
        p: [
          "Windows SmartScreen and macOS Gatekeeper look for two things: a code-signing certificate from a known publisher and, on Windows, a reputation built from many installs. Certificates cost money and, for Apple, a developer account fee. Many volunteer projects skip them, so a perfectly honest app gets flagged.",
        ],
      },
      {
        h: "What the warning does not tell you",
        ul: [
          "It does not say the file is malware. A clean file and a malicious one can both be unsigned.",
          "It does not say a signed file is safe. Attackers sometimes sign malware too.",
        ],
      },
      {
        h: "Decide using better signals",
        ul: [
          "Did you download it from the project’s own GitHub release, not a mirror?",
          "Does the project have a history: years of commits, many contributors, real issues and releases?",
          "Does the checksum match, and does a malware scan on the file come back clean?",
          "Does the app ask for more than it should, such as administrator rights for a simple tool?",
        ],
      },
      {
        h: "If you decide to proceed",
        p: [
          "On Windows, choose “More info”, then “Run anyway”. On macOS, try to open the app once, then go to System Settings → Privacy & Security and choose “Open Anyway” for that app. Do this per app, not as a blanket change to your security settings.",
        ],
      },
    ],
    picks: [
      { repo: "pbatard/rufus", why: "A popular USB tool that is widely used but is a small project with no corporate backing." },
      { repo: "iina/iina", why: "A macOS video player. It is a good example of a macOS app distributed outside the App Store." },
    ],
  },
  {
    slug: "self-hosting-for-beginners",
    title: "Self-hosting for beginners: what you need before you start",
    description: "A realistic starting guide to running your own open-source services at home or on a small server: hardware, Docker, backups and security basics.",
    updated: "2026-12-12",
    intro: "Self-hosting means running a service yourself instead of renting it: your photos, notes, monitoring or code hosting live on a machine you control. It is rewarding, and it is also real responsibility.",
    sections: [
      {
        h: "What you need",
        ul: [
          "A machine that stays on: a spare mini PC, a Raspberry Pi-class board, a NAS, or a small cloud server.",
          "Docker, which most self-hosted apps document as their main install method.",
          "A way to reach it: your home network only, a VPN, or a domain name with HTTPS.",
        ],
      },
      {
        h: "Start with one small service",
        p: [
          "Pick something low-risk and useful, like an uptime monitor or a note service, and get it running before you move anything important. Most projects give a docker run or docker compose example in their README.",
        ],
        code: "docker run -d --restart=always -p 3001:3001 -v uptime-kuma:/app/data --name uptime-kuma louislam/uptime-kuma:2",
      },
      {
        h: "Backups come first",
        p: [
          "Before you trust a service with real data, decide how you will restore it. Keep at least one copy off the machine, and test the restore once. Most data loss in home setups comes from a failed disk with no backup, not from attackers.",
        ],
      },
      {
        h: "Security basics",
        ul: [
          "Do not expose a service to the internet unless you need to. A VPN to your home network is safer than opening ports.",
          "If you do expose it, put it behind HTTPS and a reverse proxy, and use strong, unique passwords.",
          "Update regularly. Subscribe to the project’s releases so you hear about security fixes.",
        ],
      },
      {
        h: "Know when not to self-host",
        p: [
          "Email delivery, anything with legal or financial records, and anything you cannot afford to lose are usually better left with a provider unless you are ready to run them properly.",
        ],
      },
    ],
    picks: [
      { repo: "louislam/uptime-kuma", why: "A friendly first project: one container and a clear web interface." },
      { repo: "immich-app/immich", why: "A larger project once you are comfortable: needs more disk space and care with backups." },
      { repo: "coollabsio/coolify", why: "Helps deploy and manage applications on your own server." },
    ],
  },
  {
    slug: "open-source-licenses-explained",
    title: "Open-source licenses explained: MIT, Apache, GPL and AGPL",
    description: "What the common open-source licenses allow, what they require, and what it means when you are just a user of the app.",
    updated: "2026-12-12",
    intro: "Every app on GetFoss has an open-source license. For users the practical effect is simple, but the differences matter if you plan to change, share or build on the code.",
    sections: [
      {
        h: "If you just want to use the app",
        p: [
          "All of these licenses let you run the software for free, for any purpose. The differences below only matter when you copy, change or distribute the code.",
        ],
      },
      {
        h: "Permissive licenses: MIT, BSD, Apache 2.0",
        p: [
          "They let you do almost anything, including using the code inside closed-source products, as long as you keep the copyright notice. Apache 2.0 also includes an explicit patent grant, which some companies need.",
        ],
      },
      {
        h: "GPL: share-alike",
        p: [
          "If you distribute a modified version, or a program built on GPL code, you must offer the source under the same license. This keeps improvements open, and it is why GPL code rarely appears in closed-source commercial apps.",
        ],
      },
      {
        h: "AGPL: share-alike for network services",
        p: [
          "The AGPL extends the GPL to software people use over a network. If you run a modified version as a public service, you must offer your users the source. It is common for self-hosted tools whose authors want hosting companies to give back.",
        ],
      },
      {
        h: "What “no license” means",
        p: [
          "A repository with no license is not open source. By default, the author keeps all rights, so you have no permission to copy or reuse the code. GetFoss marks apps that have no license for this reason.",
        ],
      },
      {
        h: "This is not legal advice",
        p: ["If a license decision matters for a business, read the license text itself and ask a lawyer. Each app page on GetFoss links to the license the project declares on GitHub."],
      },
    ],
  },
  {
    slug: "naazhi-notes-tasks-journal-workspace",
    title: "Naazhi: an open-source workspace for notes, tasks and journal with swappable AI",
    description: "What Naazhi is, which platforms it runs on, how its AI can be swapped or switched off, and how to download and check the desktop and Android builds.",
    updated: "2026-12-12",
    intro: "Naazhi is a workspace that puts notes, to-dos, a journal, chat and a calendar in one account. It is built by Setups Works, the same team that runs GetFoss, so treat this as a first-party description and read the project’s own pages for the final word.",
    sections: [
      {
        h: "What it does",
        ul: [
          "Journal: several timestamped entries per day, a calendar view, voice entries, attachments and journals you can share and write with other people.",
          "Notes: colour cards with an editor, slash commands, attachments and version history.",
          "To-do: lists with priorities and repeats, Inbox, Today and Upcoming views, plus board and calendar layouts.",
          "Chat: folders, pinning and share links, with AI replies that can save items straight into your to-do list.",
          "Search: one search box across everything, opened with Ctrl or ⌘ + K.",
        ],
      },
      {
        h: "The AI is optional",
        p: [
          "The project’s main promise is that the AI layer is yours to control. You can swap the provider, bring your own account, or switch it off entirely and keep using it as a plain notes-and-tasks app. If privacy is your reason for looking at open-source tools, this is the setting to check first, along with what the privacy page says is sent where.",
        ],
      },
      {
        h: "Where it runs",
        p: [
          "Naazhi is a hosted service on the web, with an Android app and desktop apps for macOS and Windows that use the same account and data. An iPhone version is listed as planned. The release page offers a Windows installer for both x64 and ARM64, a universal macOS .dmg, and an Android .apk and .aab.",
        ],
      },
      {
        h: "Open source and licensing",
        p: [
          "The code is published under the AGPL-3.0 license. In practice that means you can read it, run it and change it, and anyone who runs a modified version as a public service must offer their users the source. See our licenses guide for what that means.",
        ],
      },
      {
        h: "Installing and checking the download",
        ul: [
          "Download from the project’s GitHub release, which GetFoss links to, and not from a mirror.",
          "Each release includes .sha256 files. Compare them with your download using our checksum guide.",
          "Windows may show a SmartScreen warning and macOS may ask you to confirm the first launch. Our warnings guide explains both.",
          "On Android, follow our APK guide and pick the .apk file.",
        ],
      },
    ],
    picks: [{ repo: "Setups-Works/Naazhi", why: "The Naazhi project page with release downloads and the malware-scan result." }],
  },
  {
    slug: "ai-expense-tracker-private-sms-budgeting",
    title: "AI Expense Tracker: automatic budgeting from bank SMS, kept on your phone",
    description: "How the open-source AI Expense Tracker reads bank and UPI messages on the device, what permissions it needs, how its AI assistant works, and how to install it.",
    updated: "2026-12-12",
    intro: "AI Expense Tracker is a free Android app that turns the SMS alerts your bank already sends into a running view of your spending. It is built by GetFoss’s maintainer, so this is a first-party description. Read the project’s README for current details.",
    sections: [
      {
        h: "How it works",
        p: [
          "Instead of asking you to type every purchase, the app looks for bank and UPI debit and credit messages and turns them into transactions. The project says this parsing happens on the device, and that OTPs, promotions and cashback notices are ignored. Data is stored in a local SQLite database, and the AI key is kept in the phone’s encrypted secure storage.",
        ],
      },
      {
        h: "What you get",
        ul: [
          "A dashboard with today, month and total spend, charts, a category breakdown and top merchants.",
          "Monthly and category budgets, savings goals and detection of subscriptions and autopays.",
          "A searchable timeline of transactions grouped by day.",
          "A home-screen widget and notifications with quick add-expense and add-income actions.",
          "Light, dark and system themes with a choice of accent colours.",
        ],
      },
      {
        h: "About the AI assistant",
        p: [
          "The assistant, called Aria, answers questions about your spending in plain language. It uses an online model service (Groq) with an API key that you supply. That is the one part that talks to an outside service, so before you use it, read what the app sends with each question. If you would rather keep everything on the phone, you can leave the assistant off and use the rest of the app.",
        ],
      },
      {
        h: "Permissions to expect",
        p: [
          "Reading SMS is a sensitive permission, and it is the reason an app like this is distributed as an APK from the project’s own releases. Grant it only if you are comfortable with that trade-off, and note that you can revoke it at any time in Android’s app settings. The project’s README also lists Google Mobile Ads among its dependencies, so check the app’s privacy information for what that means.",
        ],
      },
      {
        h: "Install it",
        ul: [
          "Open the app page on GetFoss and download the latest release APK. Releases also include an .aab file, which is for app stores and not for installing directly.",
          "Follow our APK guide to allow the install for your browser or file manager.",
          "Updates are manual: check the release page for a newer version.",
        ],
      },
      {
        h: "Limits",
        p: ["It is Android only, and it depends on your bank’s SMS format, so some messages may not be recognised. It is released under the MIT license."],
      },
    ],
    picks: [{ repo: "nitheeshdr/AI-Expense-Tracker-App", why: "The AI Expense Tracker project page with the APK download and scan result." }],
  },
  {
    slug: "foss-vs-open-source-vs-freeware",
    title: "Free software, open source and freeware: what’s the difference?",
    description: "Three terms people mix up. What each one means, why it matters for your privacy and wallet, and how to tell which you are downloading.",
    updated: "2026-12-12",
    intro: "A download button that says “free” can mean three very different things. The label decides whether you can read the code, whether you can leave, and who benefits if the project grows.",
    sections: [
      { h: "Freeware", p: ["Free to use, but the code is closed. You cannot inspect or change it, and the author can add ads, remove features or start charging. Many free apps on app stores are freeware."] },
      { h: "Open source", p: ["The source code is public under a license that lets you use, study, modify and share it. “Open source” is mostly about how the software is developed and licensed."] },
      { h: "Free software", p: ["Free as in freedom, not price. It emphasises the four freedoms: to run, study, change and share the program. Most free software is also open source, and the terms are often combined as FOSS or FLOSS."] },
      { h: "Open source is not always free of charge", p: ["Some open-source projects sell hosting, support or paid features while keeping the code open. Others are fully free. Check the project’s own pricing page."] },
      { h: "How to tell what you are downloading", ul: ["Look for a license file in the repository, for example MIT, Apache-2.0 or GPL.", "Be wary of “source available” projects: you can read the code but may not reuse it.", "A repository with no license is not open source, even when the code is public."] },
    ],
  },
  {
    slug: "android-app-sources-compared",
    title: "Play Store, F-Droid or GitHub: where should you get Android apps?",
    description: "A fair comparison of the three common sources for open-source Android apps: updates, signing, review and what you give up with each.",
    updated: "2026-12-12",
    intro: "Open-source Android apps are often available from more than one place. The right source depends on how much you value automatic updates, review and getting the developer’s own build.",
    sections: [
      { h: "Google Play", ul: ["Easiest: automatic updates and one-tap install.", "Apps are signed by the developer and scanned by Google, but not reviewed for open-source status.", "Some open-source apps are missing because the developer chose not to publish there."] },
      { h: "F-Droid", ul: ["A catalog made for free and open-source apps.", "F-Droid builds the apps from source itself, which lets it check the code, but updates can arrive later than the developer’s own release.", "Because F-Droid signs with its own key by default, you generally cannot switch an app between F-Droid and another source without reinstalling."] },
      { h: "GitHub releases", ul: ["You get the developer’s own build, usually the newest, as soon as it is published.", "Updates are manual unless you use a tool that watches releases.", "You verify the file yourself: see our checksum and APK guides."] },
      { h: "A practical approach", p: ["Pick one source per app and stick with it, because the signing keys differ and Android will refuse to update across them. Use GitHub releases for apps that are not on the other stores, or when you need a fix right away."] },
    ],
  },
  {
    slug: "sideload-ios-apps-ipa",
    title: "How iOS sideloading works: IPA files, certificates and limits",
    description: "What an IPA is, why iPhone sideloading is more limited than Android, and the usual ways people install open-source iOS apps.",
    updated: "2026-12-12",
    intro: "Some open-source iPhone apps are published as .ipa files on GitHub rather than on the App Store. Installing one works very differently from Android, and the details depend on your region and iOS version.",
    sections: [
      { h: "What an IPA is", p: ["An .ipa is an iOS app package. It must be signed with a certificate before iOS will run it, and the version on GitHub is often unsigned, so you or a tool signs it for your device."] },
      { h: "Common approaches", ul: ["A signing tool on a computer or a sideload app, using your Apple ID. Free accounts have strict limits, and the app must be refreshed about every seven days.", "A paid Apple developer account, which lasts longer and allows more apps.", "In some regions, alternative app marketplaces may be available. Rules vary by country and iOS version, so check Apple’s current documentation for your region."] },
      { h: "Things to know", ul: ["Only sideload from the project’s official releases, because a modified IPA can run code under your signature.", "Expect to refresh or re-sign apps on a schedule.", "Apps that need special system access may not work with ordinary signing."] },
    ],
    picks: [{ repo: "utmapp/UTM", why: "Virtual machines for iOS and macOS, distributed through several routes including sideloading." }],
  },
  {
    slug: "is-this-open-source-project-maintained",
    title: "How to tell whether an open-source app is still maintained",
    description: "A five-minute checklist for judging a GitHub project before you depend on it: releases, issues, contributors and security signals.",
    updated: "2026-12-12",
    intro: "Stars show popularity, not health. Before you rely on an app for something important, spend five minutes on these checks.",
    sections: [
      { h: "1. Recent releases", p: ["Check the date of the latest release, not just the last commit. A project can have commits but no usable release for years."] },
      { h: "2. Response to issues", p: ["Skim recent issues. You do not need every bug fixed, but a maintainer who replies, even to say no, is a good sign. Hundreds of unanswered reports are a warning."] },
      { h: "3. Number of contributors", p: ["One developer can build great software, but there is a risk when they leave. Several active contributors reduce it."] },
      { h: "4. Security signals", ul: ["A security policy that says how to report vulnerabilities.", "Published security advisories, which show that problems get handled in the open.", "The OpenSSF Scorecard, which grades development practices. GetFoss shows both on app pages."] },
      { h: "5. Your exit plan", p: ["Check that your data can be exported in a standard format. If a project disappears, that is what lets you move on."] },
    ],
  },
  {
    slug: "docker-compose-self-hosting-basics",
    title: "Docker Compose for self-hosting: a starter file and daily commands",
    description: "How to run a self-hosted app with Docker Compose: a minimal file, how to start, update and stop it, and where the data lives.",
    updated: "2026-12-12",
    intro: "Most self-hosted apps document Docker Compose as the main install method. It describes your service in one file, so you can recreate it anywhere.",
    sections: [
      { h: "A minimal compose.yaml", p: ["This example runs Uptime Kuma. Always check the project’s own README for the current image name and options."], code: "services:\n  uptime-kuma:\n    image: louislam/uptime-kuma:2\n    restart: unless-stopped\n    ports:\n      - \"3001:3001\"\n    volumes:\n      - ./data:/app/data" },
      { h: "Start, update and stop", code: "docker compose up -d        # start in the background\ndocker compose pull         # fetch newer images\ndocker compose up -d        # restart with the new image\ndocker compose logs -f      # watch the logs\ndocker compose down         # stop and remove containers" },
      { h: "Where your data lives", p: ["Containers are disposable. Your data is in the folder or volume you mount, which is ./data in the example. Back that up, because deleting it deletes your app’s state."] },
      { h: "Pin versions for important apps", p: ["A tag such as latest can change under you. For anything you depend on, pin a version, then upgrade on purpose after reading the release notes."] },
    ],
    picks: [{ repo: "louislam/uptime-kuma", why: "A good first project to try with Compose." }],
  },
  {
    slug: "windows-installers-exe-msi-portable",
    title: "EXE, MSI or portable ZIP: which Windows download should you pick?",
    description: "How to choose between installer types for open-source Windows apps, including x64 and ARM64 builds.",
    updated: "2026-12-12",
    intro: "A Windows release often lists several files. Here is what each one means.",
    sections: [
      { h: "EXE installer", p: ["The usual setup wizard. It installs for your user or the whole PC and adds a shortcut and an uninstall entry."] },
      { h: "MSI", p: ["A standard Windows installer format that IT teams like because it can be deployed and managed in bulk. For a home user it behaves like an EXE."] },
      { h: "Portable ZIP", p: ["Unzip and run. Nothing is installed, and settings usually stay in the folder, so it is good for USB sticks or trying something out. It may not update itself."] },
      { h: "x64 or ARM64?", p: ["Most PCs are x64. Choose ARM64 only for devices with an ARM processor, such as some Copilot+ laptops. You can check under Settings → System → About, where it shows “System type”."] },
      { h: "After download", p: ["Compare the checksum if one is published, and see our warnings guide if SmartScreen complains about an unsigned file."] },
    ],
    picks: [{ repo: "PowerShell/PowerShell", why: "Ships as MSI, ZIP and other packages for several architectures." }],
  },
  {
    slug: "macos-dmg-pkg-homebrew-explained",
    title: "DMG, PKG or Homebrew: how to install open-source apps on a Mac",
    description: "The three common ways open-source Mac software is delivered, what each one does, and how to remove it again.",
    updated: "2026-12-12",
    intro: "Mac downloads come in a few shapes, and each one is installed and removed differently.",
    sections: [
      { h: "DMG: drag to Applications", p: ["A disk image. Open it, drag the app into Applications, and eject the image. To uninstall, drag the app to the Bin; some apps also leave settings in your Library folder."] },
      { h: "PKG: an installer", p: ["Runs a wizard and can place files in several locations, including system folders. It is harder to remove by hand, so check whether the project documents an uninstaller."] },
      { h: "Homebrew: from the command line", p: ["Homebrew installs and updates software for you, and it keeps a list of what it installed."], code: "brew install --cask app-name\nbrew upgrade\nbrew uninstall --cask app-name" },
      { h: "Apple silicon or Intel?", p: ["Newer Macs use Apple silicon. Many projects ship a universal build that works on both. If not, choose arm64 for Apple silicon and x86_64 for Intel."] },
    ],
    picks: [{ repo: "Homebrew/brew", why: "The package manager for macOS and Linux." }, { repo: "iina/iina", why: "A macOS video player distributed as a DMG." }],
  },
  {
    slug: "back-up-self-hosted-apps",
    title: "How to back up your self-hosted apps (the 3-2-1 rule)",
    description: "A simple, realistic backup plan for a home server: what to copy, where to keep it, and how to test that restoring works.",
    updated: "2026-12-12",
    intro: "A self-hosted service is only as safe as its last good backup. A simple routine beats a complicated one that you never run.",
    sections: [
      { h: "The 3-2-1 rule", ul: ["Keep 3 copies of your data.", "On 2 different kinds of storage.", "With 1 copy off site, such as a cloud bucket or a drive at a relative’s house."] },
      { h: "What to back up", ul: ["The folders or volumes your containers mount, since that is where your data lives.", "Your compose files and configuration, so you can rebuild.", "Database dumps, for apps that use a database, because copying live database files can give a corrupt backup."] },
      { h: "Automate it", p: ["Schedule the backup with cron or your backup tool, and encrypt anything that leaves your home. Tools that keep versioned, deduplicated backups save space and let you go back in time."] },
      { h: "Test a restore", p: ["Once, on another machine or folder, restore a backup and open the app. A backup you have never restored is a hope, not a plan."] },
    ],
  },
  {
    slug: "report-bugs-and-contribute-to-open-source",
    title: "How to report a bug or contribute to an open-source app",
    description: "A beginner’s guide to filing a useful issue, suggesting a feature and making your first contribution on GitHub.",
    updated: "2026-12-12",
    intro: "Open-source projects improve because users speak up. You don’t need to write code to help.",
    sections: [
      { h: "Before you file an issue", ul: ["Search existing issues. Your problem may already be reported, and adding detail there helps more than a duplicate.", "Update to the latest version and check whether it still happens."] },
      { h: "Write a useful bug report", ul: ["What you did, step by step.", "What you expected and what happened instead.", "Your app version, operating system and device.", "Logs or a screenshot, with private details removed."] },
      { h: "Ask for features politely", p: ["Describe the problem you are trying to solve, not just the solution you have in mind. Maintainers are often volunteers, so be patient."] },
      { h: "Your first contribution", ul: ["Fix a typo or improve the documentation. These are welcome and low risk.", "Look for issues labelled “good first issue”.", "Read the project’s CONTRIBUTING file before you open a pull request."] },
      { h: "Other ways to help", p: ["Star the repository, translate the app, answer other users’ questions, or sponsor a maintainer whose work you rely on."] },
    ],
  },
];

export const guideBySlug = (slug: string) => GUIDES.find((g) => g.slug === slug);
