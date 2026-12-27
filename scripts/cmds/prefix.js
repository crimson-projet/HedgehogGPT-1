const fs = require("fs-extra");
const axios = require("axios");
const path = require("path");
const { utils } = global;

const spamTracker = new Map();

const ayanokojiImages = [
  "https://i.ibb.co/wr31FjZ3/475620c64d3a.jpg",
  "https://i.ibb.co/1f5D4zb8/8fd05ccdc92f.jpg",
  "https://i.ibb.co/8Dj24zQh/2ce27ae15197.jpg",
  "https://i.ibb.co/GQh01mXf/591942835a21.jpg",
  "https://i.ibb.co/62gvNxG/68a5f7ffe273.jpg"
];

const normalAyanokojiReplies = [
  "%1. Donnée extraite :\n• Global : %2\n• Groupe : %3\nSystème : %4.",
  "Préfixe demandé, %1. Rien de complexe :\n• Global : %2\n• Groupe : %3\nSystème : %4.",
  "Paramètres actifs, %1 :\n• Global : %2\n• Groupe : %3\nSystème : %4.",
  "Une vérification basique, %1 :\n• Global : %2\n• Groupe : %3\nSystème : %4.",
  "Clés d'exécution enregistrées, %1 :\n• Global : %2\n• Groupe : %3\nSystème : %4."
];

const spamLevel1Replies = [
  "%1. Donnée déjà fournie. Remonte le fil.",
  "Répéter la requête n'en modifie pas le résultat, %1.",
  "Défaut d'attention, %1. L'information est déjà affichée."
];

const spamLevel2Replies = [
  "%1, l'insistance est contre-productive. Le préfixe n'a pas changé.",
  "Tu testes ma patience ou tu refuses simplement de lire, %1 ?",
  "Bruit inutile, %1. Arrête."
];

const spamLevel4Replies = [
  "%1. Perte de temps confirmée. Fin de transmission.",
  "Aucune réponse supplémentaire ne sera produite pour toi, %1."
];

function formatLayout(title, body) {
  return `── ${title} ──\n${body}`;
}

module.exports = {
  config: {
    name: "prefix",
    version: "2.9",
    author: "CRIMSON",
    editor: "Kiyotaka Edition",
    countDown: 5,
    role: 0,
    description: {
      fr: "Change le préfixe du bot dans le groupe ou sur l'ensemble du système."
    },
    category: "config",
    guide: {
      fr: "   {pn} <nouveau préfixe> : change le préfixe du groupe\n"
        + "   {pn} <nouveau préfixe> -g : change le préfixe global (admin bot)\n"
        + "   {pn} reset : réinitialise le préfixe du groupe"
    }
  },

  langs: {
    fr: {
      reset: "Préfixe réinitialisé : %1",
      onlyAdmin: "Accès refusé. Réservé aux administrateurs du bot.",
      confirmGlobal: "Réagir à ce message pour confirmer le changement global.",
      confirmThisThread: "Réagir à ce message pour confirmer le changement dans ce groupe.",
      successGlobal: "Préfixe système modifié : %1",
      successThisThread: "Préfixe du groupe modifié : %1"
    }
  },

  onStart: async function ({ message, role, args, commandName, event, threadsData, getLang }) {
    if (!args[0])
      return message.SyntaxError();

    if (args[0] === "reset") {
      await threadsData.set(event.threadID, null, "data.prefix");
      return message.reply(formatLayout("RÉINITIALISATION", getLang("reset", global.GoatBot.config.prefix)));
    }

    const newPrefix = args[0];
    const formSet = {
      commandName,
      author: event.senderID,
      newPrefix
    };

    if (args[1] === "-g") {
      if (role < 2) return message.reply(formatLayout("ACCÈS REFUSÉ", getLang("onlyAdmin")));
      formSet.setGlobal = true;
    } else {
      formSet.setGlobal = false;
    }

    const confirmText = args[1] === "-g" ? getLang("confirmGlobal") : getLang("confirmThisThread");
    return message.reply(formatLayout("CONFIRMATION", confirmText), (err, info) => {
      if (err || !info?.messageID) return;
      formSet.messageID = info.messageID;
      global.GoatBot.onReaction.set(info.messageID, formSet);
    });
  },

  onReaction: async function ({ message, threadsData, event, Reaction, getLang }) {
    const { author, newPrefix, setGlobal } = Reaction;
    if (event.userID !== author) return;

    if (setGlobal) {
      global.GoatBot.config.prefix = newPrefix;
      if (global.client?.dirConfig) {
        try {
          fs.writeFileSync(global.client.dirConfig, JSON.stringify(global.GoatBot.config, null, 2));
        } catch (e) {
          console.error("[prefix] Écriture config impossible :", e.message);
        }
      }
      return message.reply(formatLayout("SUCCÈS GLOBAL", getLang("successGlobal", newPrefix)));
    }

    await threadsData.set(event.threadID, newPrefix, "data.prefix");
    return message.reply(formatLayout("SUCCÈS GROUPE", getLang("successThisThread", newPrefix)));
  },

  onChat: async function ({ event, message, usersData }) {
    if (event.body && event.body.toLowerCase() === "prefix") {
      const userId = event.senderID;
      const key = `${event.threadID}_${userId}`;
      const userName = await usersData.getName(userId);
      const realBotName = global.GoatBot.config.nickNameBot || global.GoatBot.config.nameBot || "KIYOTAKA BOT";

      let userData = spamTracker.get(key) || { count: 0, timer: null };

      if (userData.timer) clearTimeout(userData.timer);
      userData.timer = setTimeout(() => spamTracker.delete(key), 30000);

      userData.count += 1;
      spamTracker.set(key, userData);

      let rawReply = "";
      let title = "KIYOTAKA";

      if (userData.count === 1) {
        const randomImgUrl = ayanokojiImages[Math.floor(Math.random() * ayanokojiImages.length)];
        const globalPrefix = global.GoatBot.config.prefix || "/";
        const threadPrefix = utils.getPrefix(event.threadID) || globalPrefix;
        const template = normalAyanokojiReplies[Math.floor(Math.random() * normalAyanokojiReplies.length)];

        rawReply = template
          .replace(/%1/g, userName)
          .replace(/%2/g, globalPrefix)
          .replace(/%3/g, threadPrefix)
          .replace(/%4/g, realBotName);

        title = "SYSTÈME — PREFIX";
        return sendResponse(message, formatLayout(title, rawReply), randomImgUrl);
      }

      if (userData.count === 2) {
        const template = spamLevel1Replies[Math.floor(Math.random() * spamLevel1Replies.length)];
        rawReply = template.replace(/%1/g, userName);
        title = "RAPPEL";
      } else if (userData.count === 3 || userData.count === 4) {
        const template = spamLevel2Replies[Math.floor(Math.random() * spamLevel2Replies.length)];
        rawReply = template.replace(/%1/g, userName);
        title = "AVERTISSEMENT";
      } else {
        const template = spamLevel4Replies[Math.floor(Math.random() * spamLevel4Replies.length)];
        rawReply = template.replace(/%1/g, userName);
        title = "FIN DE TRANSMISSION";
      }

      return message.reply(formatLayout(title, rawReply));
    }
  }
};

async function sendResponse(message, text, imgUrl) {
  const cacheDir = path.join(__dirname, "cache");
  const cachePath = path.join(cacheDir, `prefix_${Date.now()}.jpg`);
  try {
    await fs.ensureDir(cacheDir);

    const response = await axios({
      method: "GET",
      url: imgUrl,
      responseType: "stream",
      timeout: 15000,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36"
      }
    });

    const writer = fs.createWriteStream(cachePath);
    response.data.pipe(writer);

    await new Promise((resolve, reject) => {
      writer.on("finish", resolve);
      writer.on("error", reject);
    });

    const sentMessage = await message.reply({
      body: text,
      attachment: fs.createReadStream(cachePath)
    });

    if (fs.existsSync(cachePath)) {
      fs.unlinkSync(cachePath);
    }

    return sentMessage;
  } catch (e) {
    if (fs.existsSync(cachePath)) {
      fs.unlinkSync(cachePath);
    }
    console.error("Erreur envoi image:", e.message);
    return message.reply(text);
  }
}
