/*
 * RedFCU website - embedded copy of assets/data/books.json.
 *
 * Loaded before publishing.js and book.js so the Publishing directory and
 * reader pages still work from file:// and when fetch cannot read the JSON
 * file. Keep this mirror in sync with assets/data/books.json.
 */
window.REDFCU_BOOKS = {
  "_help": "Public directory data for publishing.html and book.html. Each entry in books is one listed digital book. Fields: slug (lowercase letters, numbers, hyphens), title, subtitle (optional), author, rights (owner or rights holder stated on the listing), genre, language, published (YYYY-MM-DD), description, longDescription (optional), pricing ('free' or 'paid'), price (display text for paid titles, empty for free titles), access (array containing 'online' and/or 'pdf'), license (slug such as 'all-rights-reserved', 'cc-by-4.0', 'cc-by-sa-4.0', 'cc-by-nc-4.0', 'cc-by-nc-sa-4.0', 'cc-by-nd-4.0', 'cc-by-nc-nd-4.0', 'cc0-1.0', 'rfcful-1.0', or 'other'), licenseLabel, licenseUrl (https:// address or relative local page, empty if none), pdf (relative path under assets/books/ for free downloadable PDF titles, empty otherwise), accessUrl (author-managed external purchase or access link for paid titles, empty otherwise), accessNote (plain text note about paid or restricted access), and reader (array of chapters with title and paragraphs for online reading). Paid titles must leave pdf empty and reader empty because static hosting cannot enforce purchases or restricted access; paid authors manage payment and access outside RedFCU. Do not put private information in this file. assets/js/books.js is the embedded local fallback copy used when the site is opened from disk (file://) or when books.json cannot be fetched; keep it in sync with this file.",
  "books": [
    {
      "slug": "redfcu-community-handbook",
      "title": "RedFCU Community Handbook",
      "subtitle": "Programs, servers, and clear boundaries",
      "author": "RedFCU",
      "rights": "RedFCU",
      "genre": "Reference",
      "language": "English",
      "published": "2026-12-10",
      "description": "A plain-language guide to RedFCU programs, community servers, verification labels, and the limits of what RedFCU can and cannot do.",
      "longDescription": "This handbook collects the rules that apply across RedFCU programs and support spaces. It explains what verification means, how the Blacklist works, how to report a concern, and why RedFCU is an independent software project rather than a bank, government body, or platform.",
      "pricing": "free",
      "price": "",
      "access": [
        "online",
        "pdf"
      ],
      "license": "cc-by-nc-nd-4.0",
      "licenseLabel": "Creative Commons Attribution-NonCommercial-NoDerivatives 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-nc-nd/4.0/",
      "pdf": "assets/books/redfcu-community-handbook.pdf",
      "accessUrl": "",
      "accessNote": "",
      "reader": [
        {
          "title": "What RedFCU is and is not",
          "paragraphs": [
            "RedFCU is an independent software project. It publishes a Unity Editor assistant and is developing an AI antivirus and a VS Code Assistant. The name is branding only. RedFCU is not a bank, credit union, financial institution, government body, law-enforcement agency, or federal authority.",
            "That boundary matters when reading any RedFCU page. Verification programs record the result of an internal review. They are not legal certification, copyright registration, platform-issued verification, or a guarantee about a product. RedFCU staff can explain what a label means, but they cannot give legal advice."
          ]
        },
        {
          "title": "Programs and listings",
          "paragraphs": [
            "Every program card on the Programs page states whether the program is open, planned, or closed, and lists its requirements. Open programs have a local application form that builds a JSON file in your browser. Closed Temporary Program Applications open only at certain times and days and are otherwise closed until further notice.",
            "The public Blacklist lists only public names, statuses, reasons, and dates. A listing is an administrative decision that limits participation in RedFCU programs and RedFCU-owned support spaces. It is not a criminal record or legal finding. People on the list can use the appeal form on the Blacklist page to email one appeal file to RedFCU staff."
          ]
        }
      ]
    },
    {
      "slug": "publishing-with-redfcu",
      "title": "Publishing with RedFCU",
      "subtitle": "A short guide for authors",
      "author": "RedFCU",
      "rights": "RedFCU",
      "genre": "Guide",
      "language": "English",
      "published": "2026-12-18",
      "description": "How RedFCU Publishing lists digital books, how free and paid titles differ, and how authors choose access and licensing terms.",
      "longDescription": "RedFCU Publishing is a public, searchable directory of digital books. RedFCU can publish its own books, and independent authors can apply to have a book listed. Authors keep ownership and copyright. Each listing states its price, access method, and license so visitors can compare titles before opening a book.",
      "pricing": "free",
      "price": "",
      "access": [
        "online"
      ],
      "license": "cc-by-4.0",
      "licenseLabel": "Creative Commons Attribution 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
      "pdf": "",
      "accessUrl": "",
      "accessNote": "",
      "reader": [
        {
          "title": "The directory is the starting point",
          "paragraphs": [
            "Every listed book has a detail page with its title, author, genre, publication date, pricing, access method, and license. Online reading opens in the browser on this site. Downloadable PDF titles offer a local PDF file. Titles that offer both show both routes.",
            "The directory can be searched by title, description, author, genre, publication date, pricing, access method, and license. Free and paid titles are labelled clearly. Paid titles link to access managed by the author outside RedFCU, because this static site cannot process payments or securely restrict files."
          ]
        },
        {
          "title": "Authors keep their rights",
          "paragraphs": [
            "Independent authors keep ownership and copyright of their work. RedFCU asks for permission to list the book, host the permitted online reader or PDF, and show the details the author supplies. The publishing agreement describes that permission and the rules for removing a listing.",
            "The RedFCU Free Use License (RFCUFUL) is not applied to independent books automatically. An author may select RFCUFUL only when they own the work, have checked that it fits their goals, and explicitly choose it. RedFCU does not give legal advice about licensing."
          ]
        }
      ]
    },
    {
      "slug": "redfcu-badge-style-guide",
      "title": "RedFCU Badge and Visual Style Guide",
      "subtitle": "Emblems, badges, and clear space",
      "author": "RedFCU",
      "rights": "RedFCU",
      "genre": "Design",
      "language": "English",
      "published": "2026-12-20",
      "description": "A compact PDF reference for RedFCU emblem proportions, badge spacing, colour contrast, and consistent display on dark and light backgrounds.",
      "longDescription": "This short visual reference shows how to keep the RedFCU emblem and verification badges legible and unaltered. It covers clear space, minimum sizes, background contrast, and the difference between the project emblem and program badges.",
      "pricing": "free",
      "price": "",
      "access": [
        "pdf"
      ],
      "license": "cc-by-nd-4.0",
      "licenseLabel": "Creative Commons Attribution-NoDerivatives 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-nd/4.0/",
      "pdf": "assets/books/redfcu-badge-style-guide.pdf",
      "accessUrl": "",
      "accessNote": "",
      "reader": []
    },
    {
      "slug": "redfcu-software-notes",
      "title": "RedFCU Software Notes",
      "subtitle": "Unity, local models, and practical limits",
      "author": "RedFCU",
      "rights": "RedFCU",
      "genre": "Technology",
      "language": "English",
      "published": "2026-12-22",
      "description": "Notes on running RedFCU with the Unity Editor and a local Ollama model, including setup expectations and honest limits.",
      "longDescription": "These notes accompany the RedFCU Unity Editor assistant. They explain the local Ollama connection, why model choice and hardware matter, and what the project does not claim about accuracy, security, or compatibility.",
      "pricing": "free",
      "price": "",
      "access": [
        "online",
        "pdf"
      ],
      "license": "rfcful-1.0",
      "licenseLabel": "RedFCU Free Use License (RFCUFUL) 1.0.0",
      "licenseUrl": "licensing.html",
      "pdf": "assets/books/redfcu-software-notes.pdf",
      "accessUrl": "",
      "accessNote": "",
      "reader": [
        {
          "title": "How the setup fits together",
          "paragraphs": [
            "The current release is a Unity package imported into a Unity project. The editor assistant talks to a model served locally by Ollama. No cloud API key is required by the project, and project files are intended to stay on the local machine.",
            "Setup requires a supported Unity version and a computer that meets the current RedFCU requirements. The PC requirements checker on this site compares your answers with the published tiers and Ollama's own Windows and GPU requirements. It is a guide, not a benchmark or a guarantee."
          ]
        },
        {
          "title": "What this license covers",
          "paragraphs": [
            "This RedFCU book is published by RedFCU under the RedFCU Free Use License (RFCUFUL) 1.0.0. The full license text is reproduced on the Licensing page. It is a custom source-available license, not an OSI-approved open-source license.",
            "RFCUFUL is not applied automatically to independent books in the Publishing directory. Each book states its own license on its listing and detail page. If you are unsure which license fits your work, seek your own advice before publishing."
          ]
        }
      ]
    },
    {
      "slug": "redfcu-digital-books-sampler",
      "title": "RedFCU Digital Books Sampler",
      "subtitle": "A paid-title example with external access",
      "author": "RedFCU",
      "rights": "RedFCU",
      "genre": "Reference",
      "language": "English",
      "published": "2026-12-24",
      "description": "A paid sample title that shows how RedFCU Publishing lists a paid book while the author handles purchase and restricted access externally.",
      "longDescription": "This sample paid listing demonstrates the paid-book route in the Publishing directory. RedFCU Publishing does not process payments and does not host paid book files or full reader text on this static site. Readers contact the author to arrange purchase and access.",
      "pricing": "paid",
      "price": "USD 5.00",
      "access": [
        "online",
        "pdf"
      ],
      "license": "all-rights-reserved",
      "licenseLabel": "All rights reserved",
      "licenseUrl": "",
      "pdf": "",
      "accessUrl": "mailto:support@red-federal-code-union.com?subject=RedFCU%20Digital%20Books%20Sampler%20access",
      "accessNote": "Paid title. Purchase and restricted access are handled by the author outside RedFCU. This site does not process payments and does not host the paid files or reader text.",
      "reader": []
    }
  ]
};
