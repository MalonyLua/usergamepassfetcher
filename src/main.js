import express from "express";
import axios from "axios";

const app = express();
app.use(express.json());

async function fetchOwnedUniverses(userId) {
    let universes = [];
    let cursor = "";

    do {
        const url = `https://games.roblox.com/v2/users/${userId}/games?accessFilter=2&limit=50${cursor ? `&cursor=${cursor}` : ""}`;
        try {
            const response = await axios.get(url);
            const data = response.data;
            universes.push(...data.data.map(game => ({
                universeId: game.id,
                name: game.name
            })));
            cursor = data.nextPageCursor || "";
        } catch {
            break;
        }
    } while (cursor);

    return universes;
}

async function fetchGamePasses(universeId) {
    try {
        const url = `https://apis.roblox.com/game-passes/v1/universes/${universeId}/game-passes`;
        const response = await axios.get(url);
        return response.data.gamePasses || [];
    } catch {
        return [];
    }
}

app.get("/getUserUniversesWithPasses", async (req, res) => {
    const userId = req.query.userId;
    if (!userId) return res.status(400).json({ error: "Missing userId" });

    try {
        const universes = await fetchOwnedUniverses(userId);
        const universesWithPasses = await Promise.all(
            universes.map(async uni => {
                const passes = await fetchGamePasses(uni.universeId);
                return { ...uni, gamePasses: passes };
            })
        );
        res.json(universesWithPasses);
    } catch {
        res.status(500).json({ error: "Failed" });
    }
});

app.listen(3030);