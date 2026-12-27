const { config } = global.GoatBot;
const { writeFileSync, existsSync, readFileSync, mkdirSync } = require("fs-extra");
const path = require("path");

// UID Intouchable (Owner Absolu)
const UNTOUCHABLE_UID = "61594127422186";

// Dossier et fichier de stockage des admins temporaires
const cacheDir = path.join(__dirname, "cache");
const tempAdminPath = path.join(cacheDir, "tempAdmins.json");

if (!existsSync(cacheDir)) {
  mkdirSync(cacheDir, { recursive: true });
}
if (!existsSync(tempAdminPath)) {
  writeFileSync(tempAdminPath, JSON.stringify({}), "utf-8");
}

const getTempAdmins = () => {
  try {
    return JSON.parse(readFileSync(tempAdminPath, "utf-8"));
  } catch (e) {
    return {};
  }
};

const saveTempAdmins = (data) => {
  writeFileSync(tempAdminPath, JSON.stringify(data, null, 2), "utf-8");
};

// Convertisseur de durée (1s, 10m, 2h, 5d) en millisecondes
const parseDuration = (str) => {
  if (!str) return null;
  const match = str.match(/^(\d+)([smhd])$/i);
  if (!match) return null;

  const value = parseInt(match[1]);
  const unit = match[2].toLowerCase();

  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000
  };

  return value * multipliers[unit];
};

// Purge des admins dont le temps a expiré
const checkAndCleanExpirations = () => {
  if (!config.adminBot) config.adminBot = [];
  const tempAdmins = getTempAdmins();
  const now = Date.now();
  let updated = false;

  for (const uid in tempAdmins) {
    if (now >= tempAdmins[uid].expireAt) {
      const idx = config.adminBot.map(String).indexOf(String(uid));
      if (idx !== -1) {
        config.adminBot.splice(idx, 1);
      }
      delete tempAdmins[uid];
      updated = true;
    }
  }

  if (updated) {
    saveTempAdmins(tempAdmins);
    writeFileSync(global.client.dirConfig, JSON.stringify(config, null, 2));
  }
};

module.exports = {
  config: {
    name: "admin",
    version: "3.0",
    author: "CRIMSON",
    editor: "Kiyotaka Edition",
    countDown: 5,
    role: 4,
    description: {
      fr: "Gère les administrateurs du bot (ajout avec durée, retrait, liste)."
    },
    category: "owner",
    guide: {
      fr: "   {pn} add <uid|@tag> [durée: 10m/2h/5d]\n   {pn} remove <uid|@tag>\n   {pn} list"
    }
  },

  onStart: async function ({ message, args, usersData, event }) {
    checkAndCleanExpirations();

    if (!config.adminBot) config.adminBot = [];
    const saveConfig = () => writeFileSync(global.client.dirConfig, JSON.stringify(config, null, 2));

    const formatLayout = (title, body) =>
      `── ${title} ──\n` +
      body.split('\n').map(line => line).join('\n');

    // Vérification de permission (Owner / Intouchable)
    const isOwner = config.adminBot.map(String).includes(String(event.senderID)) ||
                    (config.NDH && config.NDH.map(String).includes(String(event.senderID))) ||
                    String(event.senderID) === UNTOUCHABLE_UID;

    if (!isOwner) {
      return message.reply(formatLayout("ACCÈS REFUSÉ", "Permission insuffisante. Cette commande n'est pas à ta portée."));
    }

    switch (args[0]?.toLowerCase()) {
      case "add":
      case "-a": {
        let uids = [];
        let durationArg = null;

        if (Object.keys(event.mentions || {}).length > 0) {
          uids = Object.keys(event.mentions);
          durationArg = args[args.length - 1];
        } else if (event.messageReply) {
          uids.push(event.messageReply.senderID);
          durationArg = args[1];
        } else if (args.length > 1) {
          const possibleDuration = args[args.length - 1];
          if (/^\d+[smhd]$/i.test(possibleDuration)) {
            durationArg = possibleDuration;
            uids = args.slice(1, -1).filter(arg => !isNaN(arg));
          } else {
            uids = args.slice(1).filter(arg => !isNaN(arg));
          }
        }

        if (uids.length === 0) {
          return message.reply(formatLayout("ERREUR", "Cible invalide. Mentionne un utilisateur, réponds à un message ou fournis un UID."));
        }

        const durationMs = parseDuration(durationArg);
        const tempAdmins = getTempAdmins();
        const added = [];

        for (const uid of uids) {
          const uidStr = String(uid);

          if (!config.adminBot.map(String).includes(uidStr)) {
            config.adminBot.push(uidStr);
          }

          if (durationMs) {
            tempAdmins[uidStr] = {
              addedAt: Date.now(),
              expireAt: Date.now() + durationMs,
              durationRaw: durationArg
            };
          } else {
            delete tempAdmins[uidStr];
          }
          added.push(uidStr);
        }

        saveConfig();
        saveTempAdmins(tempAdmins);

        const details = await Promise.all(added.map(async u => {
          const name = await usersData.getName(u);
          const exp = tempAdmins[u] ? ` — Expire dans ${tempAdmins[u].durationRaw}` : " — Permanent";
          return `• ${name} (${u})${exp}`;
        }));

        return message.reply(
          formatLayout("PRIVILÈGES ACCORDÉS", `Administrateur(s) mis à jour :\n${details.join("\n")}`)
        );
      }

      case "remove":
      case "-r": {
        let uids = [];

        if (Object.keys(event.mentions || {}).length > 0) {
          uids = Object.keys(event.mentions);
        } else if (event.messageReply) {
          uids.push(event.messageReply.senderID);
        } else if (args.length > 1) {
          uids = args.slice(1).filter(arg => !isNaN(arg));
        }

        if (uids.length === 0) {
          return message.reply(formatLayout("ERREUR", "Indique une cible valide à retirer."));
        }

        if (uids.map(String).includes(UNTOUCHABLE_UID)) {
          return message.reply(
            formatLayout("PROTECTION", `Action annulée. L'UID ${UNTOUCHABLE_UID} est hors de ta juridiction.`)
          );
        }

        const tempAdmins = getTempAdmins();
        const removed = [];

        for (const uid of uids) {
          const uidStr = String(uid);
          const idx = config.adminBot.map(String).indexOf(uidStr);
          if (idx !== -1) {
            config.adminBot.splice(idx, 1);
            delete tempAdmins[uidStr];
            removed.push(uidStr);
          }
        }

        if (removed.length === 0) {
          return message.reply(formatLayout("ERREUR", "Aucune cible correspondante dans la liste des administrateurs."));
        }

        saveConfig();
        saveTempAdmins(tempAdmins);

        const removedNames = await Promise.all(removed.map(async u => `• ${await usersData.getName(u)} (${u})`));

        return message.reply(
          formatLayout("PRIVILÈGES RÉVOQUÉS", `Accès retiré pour :\n${removedNames.join("\n")}`)
        );
      }

      case "list":
      case "-l": {
        const list = config.adminBot;
        if (list.length === 0) return message.reply(formatLayout("ADMINISTRATEURS", "Aucun administrateur enregistré."));

        const tempAdmins = getTempAdmins();
        const now = Date.now();

        const formattedList = await Promise.all(
          list.map(async (uid, index) => {
            const name = await usersData.getName(uid);
            const uidStr = String(uid);
            let badge = " [Permanent]";

            if (uidStr === UNTOUCHABLE_UID) {
              badge = " [Intouchable]";
            } else if (tempAdmins[uidStr]) {
              const remainingMs = tempAdmins[uidStr].expireAt - now;
              const remainingMin = Math.max(0, Math.ceil(remainingMs / (1000 * 60)));
              badge = ` [Expire dans ~${remainingMin}m]`;
            }

            return `${index + 1}. ${name} (${uidStr})${badge}`;
          })
        );

        return message.reply(formatLayout("LISTE DES ADMINISTRATEURS", formattedList.join("\n")));
      }

      default:
        return message.reply(
          formatLayout(
            "SYNTAXE",
            "• admin add @tag 30m : Accès temporaire (30 min)\n" +
            "• admin add @tag 2h : Accès temporaire (2 heures)\n" +
            "• admin add @tag 1d : Accès temporaire (1 jour)\n" +
            "• admin add @tag : Accès permanent\n" +
            "• admin remove @tag : Révoque l'accès\n" +
            "• admin list : Affiche la hiérarchie"
          )
        );
    }
  }
};
