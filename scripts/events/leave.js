const { getTime } = global.utils;

module.exports = {
        config: {
                name: "leave",
                version: "1.7",
                author: "NTKhang",
                editor: "CRIMSON × Kiyotaka Edition",
                category: "events"
        },

        langs: {
                fr: {
                        session1: "matin",
                        session2: "midi",
                        session3: "après-midi",
                        session4: "soir",
                        leaveType1: "a quitté",
                        leaveType2: "a été expulsé de",
                        defaultLeaveMessage: "{userNameTag}"
                }
        },

        onStart: async ({ threadsData, message, event, api, usersData, getLang }) => {
                if (event.logMessageType == "log:unsubscribe") {
                        const { threadID } = event;
                        const threadData = await threadsData.get(threadID);

                        if (!threadData?.settings?.sendLeaveMessage)
                                return;

                        const { leftParticipantFbId } = event.logMessageData;

                        if (leftParticipantFbId == api.getCurrentUserID())
                                return;

                        const hours = getTime("HH");
                        const threadName = threadData.threadName || "ce groupe";
                        const userName = await usersData.getName(leftParticipantFbId);

                        const isSelfLeave = leftParticipantFbId == event.author;

                        // Phrases pour départ volontaire (Kiyotaka Edition)
                        const selfLeaveQuotes = [
                                "{userNameTag} s'est retiré de {boxName}. Un élément de moins à évaluer.",
                                "{userNameTag} a quitté {boxName}. Aucun impact sur l'équilibre du groupe.",
                                "Départ enregistré : {userNameTag} à {time}h ({session}).",
                                "{userNameTag} a choisi de sortir de {boxName}. Décision sans conséquence.",
                                "Absence constatée : {userNameTag} n'est plus dans {boxName}."
                        ];

                        // Phrases pour expulsion (Kiyotaka Edition)
                        const kickedQuotes = [
                                "{userNameTag} a été retiré de {boxName} à {time}h. Décision exécutée.",
                                "Expulsion confirmée : {userNameTag} hors de {boxName} ({session}).",
                                "{userNameTag} ne fait plus partie de {boxName}. Fin de la variable.",
                                "Retrait forcé de {userNameTag} dans {boxName}. Dossier clos.",
                                "{userNameTag} a été écarté de {boxName} à {time}h."
                        ];

                        const quotesPool = isSelfLeave ? selfLeaveQuotes : kickedQuotes;
                        const randomQuote = quotesPool[Math.floor(Math.random() * quotesPool.length)];

                        let leaveMessage = `── KIYOTAKA ──\n\n${randomQuote}\n\nHeure : {time}h ({session})\nGroupe : {boxName}`;

                        const form = {
                                mentions: [{
                                        tag: userName,
                                        id: leftParticipantFbId
                                }]
                        };

                        leaveMessage = leaveMessage
                                .replace(/\{userName\}|\{userNameTag\}/g, userName)
                                .replace(/\{type\}/g, isSelfLeave ? getLang("leaveType1") : getLang("leaveType2"))
                                .replace(/\{threadName\}|\{boxName\}/g, threadName)
                                .replace(/\{time\}/g, hours)
                                .replace(/\{session\}/g, hours <= 10 ?
                                        getLang("session1") :
                                        hours <= 12 ?
                                                getLang("session2") :
                                                hours <= 18 ?
                                                        getLang("session3") :
                                                        getLang("session4")
                                );

                        form.body = leaveMessage;
                        message.send(form);
                }
        }
};
