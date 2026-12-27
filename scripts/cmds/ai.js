const axios = require("axios");
const fs = require("fs");
const fsp = require("fs").promises;
const path = require("path");

const MEMORY_FILE = path.join(__dirname, "kiyotaka_memory.json");

const AI_API_URL =
    "https://christus-s-apis.vercel.app/api/na/ai/gemini";

const IMG2PROMPT_API_URL =
    "https://smfahim.xyz/ai/img2prompt/v3";

/* =========================
   MÉMOIRE
========================= */

if (!fs.existsSync(MEMORY_FILE)) {
    fs.writeFileSync(
        MEMORY_FILE,
        JSON.stringify({}, null, 2)
    );
}

async function loadMemory() {
    try {
        const data = await fsp.readFile(
            MEMORY_FILE,
            "utf8"
        );

        const memory = JSON.parse(data);

        if (
            !memory ||
            typeof memory !== "object" ||
            Array.isArray(memory)
        ) {
            return {};
        }

        return memory;
    } catch {
        return {};
    }
}

async function saveMemory(memory) {
    await fsp.writeFile(
        MEMORY_FILE,
        JSON.stringify(memory, null, 2)
    );
}

/* =========================
   NOM UTILISATEUR
========================= */

async function getName(api, uid) {
    try {
        const info = await api.getUserInfo(uid);

        return (
            info?.[uid]?.name ||
            "Utilisateur"
        );
    } catch {
        return "Utilisateur";
    }
}

/* =========================
   IMAGES
========================= */

function extractImageUrls(event) {
    const urls = [];

    for (const att of event?.attachments || []) {
        if (
            (
                att.type === "photo" ||
                att.type === "image"
            ) &&
            att.url
        ) {
            urls.push(att.url);
        }
    }

    for (
        const att of
        event?.messageReply?.attachments || []
    ) {
        if (
            (
                att.type === "photo" ||
                att.type === "image"
            ) &&
            att.url
        ) {
            urls.push(att.url);
        }
    }

    return [...new Set(urls)];
}

/* =========================
   ANALYSE IMAGE
========================= */

async function analyzeImage(imageUrl) {
    try {
        const response = await axios.get(
            IMG2PROMPT_API_URL,
            {
                params: {
                    imageUrl,
                    language: "fr",
                    model: 0
                },
                timeout: 60000
            }
        );

        const data = response.data;

        if (
            data?.success &&
            typeof data?.prompt === "string"
        ) {
            return data.prompt;
        }

        if (
            typeof data?.prompt === "string"
        ) {
            return data.prompt;
        }

        if (
            typeof data?.result?.prompt === "string"
        ) {
            return data.result.prompt;
        }

        if (
            typeof data?.result === "string"
        ) {
            return data.result;
        }

        return null;

    } catch (error) {

        console.log(
            "[KIYOTAKA] Analyse image :",
            error.message
        );

        return null;
    }
}

/* =========================
   RECHERCHE WEB
========================= */

async function searchWeb(query) {
    try {

        const response = await axios.get(
            "https://www.google.com/search",
            {
                params: {
                    q: query,
                    hl: "fr"
                },
                headers: {
                    "User-Agent":
                        "Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36"
                },
                timeout: 20000
            }
        );

        const html = response.data;

        const text = html
            .replace(
                /<script[\s\S]*?<\/script>/gi,
                " "
            )
            .replace(
                /<style[\s\S]*?<\/style>/gi,
                " "
            )
            .replace(
                /<[^>]+>/g,
                " "
            )
            .replace(
                /\s+/g,
                " "
            )
            .trim();

        return text.substring(0, 12000);

    } catch (error) {

        console.log(
            "[KIYOTAKA] Recherche Web :",
            error.message
        );

        return null;
    }
}

/* =========================
   DÉTECTION RECHERCHE
========================= */

function needsWebSearch(prompt) {

    const words = [
        "cherche",
        "recherche",
        "internet",
        "web",
        "info",
        "information",
        "informations",
        "c'est quoi",
        "c’est quoi",
        "qui est",
        "quel est",
        "quelle est",
        "prix",
        "date",
        "origine",
        "histoire",
        "actualité",
        "actuel",
        "actuelle",
        "récent",
        "récente",
        "vérifie",
        "vérifier",
        "confirme",
        "confirmer",
        "identifie",
        "identifier",
        "nom",
        "marque",
        "modèle",
        "produit",
        "personnage",
        "lieu"
    ];

    const lower =
        prompt.toLowerCase();

    return words.some(
        word => lower.includes(word)
    );
}

/* =========================
   COMMANDE
========================= */

module.exports = {

    config: {
        name: "ai",
        version: "18.2",
        author: "CRIMSON D-SHADOW",
        editor: "Kiyotaka Edition",
        countDown: 3,
        role: 0,
        category: "ai",

        aliases: [
            "kiyotaka",
            "gpt",
            "ai"
        ]
    },

    /* =========================
       ON START
    ========================= */

    onStart: async function ({
        api,
        event,
        message,
        args
    }) {

        const prompt =
            args.join(" ").trim();

        await this.process(
            api,
            event,
            message,
            prompt
        );
    },

    /* =========================
       ON CHAT
    ========================= */

    onChat: async function ({
        api,
        event,
        message
    }) {

        const body =
            event?.body || "";

        if (
            !/^(kiyotaka|marin|marine|box)\b/i.test(body)
        ) {
            return;
        }

        const prompt =
            body
                .replace(
                    /^(kiyotaka|marin|marine|box)\b/i,
                    ""
                )
                .trim();

        await this.process(
            api,
            event,
            message,
            prompt
        );
    },

    /* =========================
       ON REPLY
    ========================= */

    onReply: async function ({
        api,
        event,
        message,
        Reply
    }) {

        const prompt =
            event?.body?.trim() || "";

        const previousImages =
            Array.isArray(Reply?.imageUrls)
                ? Reply.imageUrls
                : [];

        await this.process(
            api,
            event,
            message,
            prompt,
            previousImages
        );
    },

    /* =========================
       PROCESS
    ========================= */

    process: async function (
        api,
        event,
        message,
        prompt,
        previousImages = []
    ) {

        try {

            const uid =
                String(event.senderID);

            const CREATOR_UID = "61596092882423";
            const isCreator = (uid === CREATOR_UID);

            const name =
                await getName(
                    api,
                    uid
                );

            const memory =
                await loadMemory();

            const history = Array.isArray(memory[uid])
                ? memory[uid].slice(-6)
                : [];

            const historyText = history.length > 0
                ? history
                    .map(h => `Utilisateur: ${h.user}\nKiyotaka: ${h.assistant}`)
                    .join("\n---\n")
                : "Aucun historique récent.";

            /* =====================
               RÉCUPÉRER LES IMAGES
            ===================== */

            let imageUrls =
                extractImageUrls(event);

            if (
                imageUrls.length === 0 &&
                Array.isArray(previousImages)
            ) {
                imageUrls =
                    previousImages;
            }

            /* =====================
               ANALYSE
            ===================== */

            let imageContext = "";

            if (
                imageUrls.length > 0
            ) {

                const descriptions = [];

                for (
                    const imageUrl of imageUrls
                ) {

                    const description =
                        await analyzeImage(
                            imageUrl
                        );

                    if (description) {
                        descriptions.push(
                            description
                        );
                    }
                }

                if (
                    descriptions.length > 0
                ) {

                    imageContext = `
[ANALYSE D'IMAGE]

${descriptions.join("\n\n")}

Utilise ces éléments de façon objective pour évaluer ce qui est visible.
`;
                }
            }

            /* =====================
               RECHERCHE WEB
            ===================== */

            let webContext = "";

            const shouldSearch =
                needsWebSearch(prompt) ||
                (
                    imageUrls.length > 0 &&
                    /identifie|identifier|nom|marque|modèle|model|produit|personnage|lieu|information|info/i
                        .test(prompt)
                );

            if (shouldSearch) {

                const searchQuery = `
${prompt}

Éléments détectés dans l'image :
${imageContext.substring(0, 3500)}
`;

                const searchResult =
                    await searchWeb(
                        searchQuery
                    );

                if (searchResult) {

                    webContext = `
[DONNÉES WEB]

${searchResult}

RÈGLE :
N'exploite que les faits pertinents. Si une donnée n'est pas vérifiable, signale-le froidement.
`;
                }
            }

            /* =====================
               QUESTION
            ===================== */

            const userPrompt =
                prompt ||
                (
                    imageUrls.length > 0
                        ? "Analyse cette image et extrais les faits utiles."
                        : "Présente-toi brièvement."
                );

            /* =====================
               PERSONNALITÉ KIYOTAKA
            ===================== */

            const fullPrompt = `
Tu es KIYOTAKA AYANOKOUJI.

Personnalité :
- Calme, détaché, calculateur, lucide, zéro émotion superflue.
- Réponses concises, structurées, pragmatiques.
- Aucun enthousiasme artificiel, aucune flatterie creuse.
- Tu réponds en français.

STATUT DE L'INTERLOCUTEUR :
- UID : ${uid}
- Créateur (Brayan / CRIMSON) : ${isCreator ? "Oui. Reconnais son rôle sans te prosterner." : "Non. Traite-le comme un pion ou un interlocuteur ordinaire."}

HISTORIQUE RÉCENT :
${historyText}

RÈGLES :
- N'utilise pas d'emojis décoratifs.
- Si une recherche Web est fournie, ne fabrique aucun fait absent des données.
- Si l'identification d'une image est incertaine, dis-le sans détour.

========================

UTILISATEUR :
${name}

${imageContext}

${webContext}

========================

ENTRÉE :
${userPrompt}
`;

            /* =====================
               APPEL IA
            ===================== */

            const response =
                await axios.post(
                    AI_API_URL,
                    {
                        prompt: fullPrompt
                    },
                    {
                        headers: {
                            "Content-Type":
                                "application/json"
                        },
                        timeout: 60000
                    }
                );

            const data =
                response.data;

            let answer = null;

            if (
                typeof data?.result?.answer ===
                "string"
            ) {
                answer =
                    data.result.answer;
            } else if (
                typeof data?.result ===
                "string"
            ) {
                answer =
                    data.result;
            } else if (
                typeof data?.answer ===
                "string"
            ) {
                answer =
                    data.answer;
            }

            if (!answer) {
                throw new Error(
                    "L'API IA n'a renvoyé aucune réponse valide."
                );
            }

            /* =====================
               MÉMOIRE
            ===================== */

            if (
                !Array.isArray(memory[uid])
            ) {
                memory[uid] = [];
            }

            memory[uid].push({
                user: userPrompt,
                assistant: answer,
                timestamp: Date.now()
            });

            if (
                memory[uid].length > 20
            ) {
                memory[uid] =
                    memory[uid].slice(-20);
            }

            await saveMemory(
                memory
            );

            /* =====================
               STYLE FINAL
            ===================== */

            const decoratedAnswer =
`── KIYOTAKA ──
${answer}`;

            const sent =
                await message.reply(
                    decoratedAnswer
                );

            /* =====================
               CONSERVER L'IMAGE
            ===================== */

            if (
                sent?.messageID &&
                global.GoatBot?.onReply
            ) {

                global.GoatBot.onReply.set(
                    sent.messageID,
                    {
                        commandName:
                            this.config.name,

                        author:
                            uid,

                        imageUrls:
                            imageUrls
                    }
                );
            }

        } catch (error) {

            console.log(
                "\n========== KIYOTAKA ERROR =========="
            );

            console.log(
                "MESSAGE :",
                error?.message
            );

            console.log(
                "STATUS :",
                error?.response?.status
            );

            console.log(
                "DATA :",
                error?.response?.data
            );

            console.log(
                "====================================\n"
            );

            await message.reply(
`── KIYOTAKA 🍁 ──
Échec d'exécution.

${error?.message || "Erreur inconnue"}`
            );
        }
    }
};
