const { getStreamsFromAttachment, log } = global.utils;

const mediaTypes = ["photo", "png", "animated_image", "video", "audio"];

module.exports = {
        config: {
                name: "callad",
                version: "2.0",
                author: "Crimson × Kiyotaka édition",
                countDown: 5,
                role: 0,

                description: {
                        fr: "Transmettre un rapport, une suggestion, un bug ou un message aux administrateurs."
                },

                category: "contacts admin",

                guide: {
                        fr: "{pn} <message>"
                }
        },

        langs: {
                fr: {
                        missingMessage:
                                "── KIYOTAKA ──\nMessage manquant. Précise ce que tu veux transmettre.",

                        sendByGroup:
                                "\nGroupe : %1\nThread ID : %2",

                        sendByUser:
                                "\nCanal : privé",

                        content:
                                "\n\n── TRANSMISSION ──\n%1\nRépondre à ce message pour ouvrir l'échange.",

                        success:
                                "── KIYOTAKA ──\nTransmission exécutée vers %1 administrateur(s).\n\n%2",

                        failed:
                                "── KIYOTAKA ──\nÉchec de transmission vers %1 administrateur(s).\n\n%2\nVérifier la console.",

                        reply:
                                "── RÉPONSE ADMIN : %1 ──\n%2\nRépondre à ce message pour poursuivre.",

                        replySuccess:
                                "── KIYOTAKA ──\nRéponse transmise.",

                        feedback:
                                "── RETOUR : %1 ──\nID : %2%3\n\n%4\nRépondre à ce message pour traiter.",

                        replyUserSuccess:
                                "── KIYOTAKA ──\nRetour transmis.",

                        noAdmin:
                                "── KIYOTAKA ──\nAucun administrateur configuré."
                }
        },

        onStart: async function ({
                args,
                message,
                event,
                usersData,
                threadsData,
                api,
                commandName,
                getLang
        }) {
                const { config } = global.GoatBot;

                if (!args[0])
                        return message.reply(getLang("missingMessage"));

                const { senderID, threadID, isGroup } = event;

                if (!config.adminBot || config.adminBot.length === 0)
                        return message.reply(getLang("noAdmin"));

                const senderName = await usersData.getName(senderID);

                const msg =
                        "── KIYOTAKA ──" +
                        `\nUtilisateur : ${senderName}` +
                        `\nID : ${senderID}` +
                        (
                                isGroup
                                        ? getLang(
                                                "sendByGroup",
                                                (await threadsData.get(threadID)).threadName,
                                                threadID
                                        )
                                        : getLang("sendByUser")
                        );

                const formMessage = {
                        body: msg + getLang("content", args.join(" ")),
                        mentions: [{
                                id: senderID,
                                tag: senderName
                        }],
                        attachment: await getStreamsFromAttachment(
                                [
                                        ...event.attachments,
                                        ...(event.messageReply?.attachments || [])
                                ].filter(item => mediaTypes.includes(item.type))
                        )
                };

                const successIDs = [];
                const failedIDs = [];

                const adminNames = await Promise.all(
                        config.adminBot.map(async item => ({
                                id: item,
                                name: await usersData.getName(item)
                        }))
                );

                for (const uid of config.adminBot) {
                        try {
                                const messageSend = await api.sendMessage(
                                        formMessage,
                                        uid
                                );

                                successIDs.push(uid);

                                global.GoatBot.onReply.set(messageSend.messageID, {
                                        commandName,
                                        messageID: messageSend.messageID,
                                        threadID,
                                        messageIDSender: event.messageID,
                                        type: "userCallAdmin"
                                });
                        }
                        catch (err) {
                                failedIDs.push({
                                        adminID: uid,
                                        error: err
                                });
                        }
                }

                let msg2 = "";

                if (successIDs.length > 0) {
                        msg2 += getLang(
                                "success",
                                successIDs.length,
                                adminNames
                                        .filter(item => successIDs.includes(item.id))
                                        .map(item => `• ${item.name} (<@${item.id}>)`)
                                        .join("\n")
                        );
                }

                if (failedIDs.length > 0) {
                        msg2 += getLang(
                                "failed",
                                failedIDs.length,
                                failedIDs
                                        .map(item =>
                                                `• <@${item.adminID}> (${adminNames.find(
                                                        item2 => item2.id == item.adminID
                                                )?.name || item.adminID})`
                                        )
                                        .join("\n")
                        );

                        log.err("CALL ADMIN", failedIDs);
                }

                return message.reply({
                        body: msg2,
                        mentions: adminNames.map(item => ({
                                id: item.id,
                                tag: item.name
                        }))
                });
        },

        onReply: async function ({
                args,
                event,
                api,
                message,
                Reply,
                usersData,
                commandName,
                getLang
        }) {
                const {
                        type,
                        threadID,
                        messageIDSender
                } = Reply;

                const senderName = await usersData.getName(event.senderID);
                const { isGroup } = event;

                switch (type) {

                        case "userCallAdmin": {
                                const formMessage = {
                                        body: getLang(
                                                "reply",
                                                senderName,
                                                args.join(" ")
                                        ),

                                        mentions: [{
                                                id: event.senderID,
                                                tag: senderName
                                        }],

                                        attachment: await getStreamsFromAttachment(
                                                event.attachments.filter(
                                                        item => mediaTypes.includes(item.type)
                                                )
                                        )
                                };

                                api.sendMessage(
                                        formMessage,
                                        threadID,
                                        (err, info) => {
                                                if (err)
                                                        return message.err(err);
                                                if (!info?.messageID)
                                                        return;

                                                message.reply(
                                                        getLang("replyUserSuccess")
                                                );

                                                global.GoatBot.onReply.set(
                                                        info.messageID,
                                                        {
                                                                commandName,
                                                                messageID: info.messageID,
                                                                messageIDSender: event.messageID,
                                                                threadID: event.threadID,
                                                                type: "adminReply"
                                                        }
                                                );
                                        },
                                        messageIDSender
                                );

                                break;
                        }

                        case "adminReply": {
                                let sendByGroup = "";

                                if (isGroup) {
                                        const {
                                                threadName
                                        } = await api.getThreadInfo(
                                                event.threadID
                                        );

                                        sendByGroup = getLang(
                                                "sendByGroup",
                                                threadName,
                                                event.threadID
                                        );
                                }

                                const formMessage = {
                                        body: getLang(
                                                "feedback",
                                                senderName,
                                                event.senderID,
                                                sendByGroup,
                                                args.join(" ")
                                        ),

                                        mentions: [{
                                                id: event.senderID,
                                                tag: senderName
                                        }],

                                        attachment: await getStreamsFromAttachment(
                                                event.attachments.filter(
                                                        item => mediaTypes.includes(item.type)
                                                )
                                        )
                                };

                                api.sendMessage(
                                        formMessage,
                                        threadID,
                                        (err, info) => {
                                                if (err)
                                                        return message.err(err);
                                                if (!info?.messageID)
                                                        return;

                                                message.reply(
                                                        getLang("replySuccess")
                                                );

                                                global.GoatBot.onReply.set(
                                                        info.messageID,
                                                        {
                                                                commandName,
                                                                messageID: info.messageID,
                                                                messageIDSender: event.messageID,
                                                                threadID: event.threadID,
                                                                type: "userCallAdmin"
                                                        }
                                                );
                                        },
                                        messageIDSender
                                );

                                break;
                        }

                        default:
                                break;
                }
        }
};
