const MODULE_ID = "sword-world-standard-combat";
const TRACKER_ID = "swsc-position-tracker";
const CONTROL_TOOL_ID = "swscTracker";

let positionBarElement = null;
let refreshFrame = null;
let lastPositionSignature = "";
let tickerMonitorActive = false;
let trackerEnabled = false;

/* =========================================
   COLOR SCHEMES
   ========================================= */

const COLOR_SCHEMES = {
    classic: {
        label: "Classic",
        muted: "#999da4",
        background: "rgba(25, 26, 29, 0.97)",
        border: "#414348",
        text: "#dedede",
        title: "#e4d3ad",
        ally: "#9dbbd4",
        enemy: "#d49a91",
        skirmish: "#96564e",
        gold: "#c6a96b"
    },

    midnight: {
        label: "Midnight",
        muted: "#91a6c5",
        background: "rgba(14, 20, 34, 0.97)",
        border: "#34445e",
        text: "#dce6f5",
        title: "#a9c8f2",
        ally: "#72b9ef",
        enemy: "#e58c9b",
        skirmish: "#526eaa",
        gold: "#8eaddb"
    },

    forest: {
        label: "Forest",
        muted: "#9caf9e",
        background: "rgba(20, 29, 24, 0.97)",
        border: "#405348",
        text: "#dce5dc",
        title: "#c4d8a8",
        ally: "#91c5a0",
        enemy: "#d99b87",
        skirmish: "#587b55",
        gold: "#b4bd78"
    },

    crimson: {
        label: "Crimson",
        muted: "#bda5a8",
        background: "rgba(31, 19, 22, 0.97)",
        border: "#604047",
        text: "#eadfe0",
        title: "#e8b8b8",
        ally: "#a8c4d9",
        enemy: "#ef9999",
        skirmish: "#984b54",
        gold: "#d6a06d"
    },

    royal: {
        label: "Royal",
        muted: "#aa9cbe",
        background: "rgba(26, 20, 39, 0.97)",
        border: "#514267",
        text: "#e5dff0",
        title: "#d2b7f0",
        ally: "#9cbbe8",
        enemy: "#df9bb7",
        skirmish: "#76548f",
        gold: "#d5b875"
    },

    desert: {
        label: "Desert",
        muted: "#b9a98f",
        background: "rgba(39, 31, 24, 0.97)",
        border: "#675442",
        text: "#eee2ce",
        title: "#e8c995",
        ally: "#a6c4c7",
        enemy: "#d99b79",
        skirmish: "#936344",
        gold: "#d7b36e"
    },

    monochrome: {
        label: "Monochrome",
        muted: "#a8a8a8",
        background: "rgba(20, 20, 20, 0.97)",
        border: "#505050",
        text: "#e0e0e0",
        title: "#ffffff",
        ally: "#c4cbd2",
        enemy: "#a0a0a0",
        skirmish: "#666666",
        gold: "#c0c0c0"
    }
};

/* =========================================
   TRACKER UI SETTINGS
   ========================================= */

const TRACKER_SETTINGS = {
    colorScheme: {
        type: String,
        default: "classic",
        name: "Color Scheme"
    },

    alignment: {
        type: String,
        default: "center",
        name: "Horizontal Alignment"
    },

    vertical: {
        type: String,
        default: "bottom",
        name: "Vertical Placement"
    },

    offsetX: {
        type: Number,
        default: 0,
        name: "Horizontal Offset (px)"
    },

    offsetY: {
        type: Number,
        default: 12,
        name: "Vertical Offset (px)"
    },

    font: {
        type: String,
        default: "Signika",
        name: "Font Family"
    },

    fontSize: {
        type: Number,
        default: 12,
        name: "Base Font Size"
    },

    titleSize: {
        type: Number,
        default: 13,
        name: "Title Font Size"
    },

    uiScale: {
        type: Number,
        default: 100,
        name: "Tracker UI Size",
        hint: "Resize the entire combat tracker. 100% is the normal size.",
        range: {
            min: 70,
            max: 140,
            step: 5
        }
    }
};

function registerTrackerSettings() {
    for (const [key, definition] of Object.entries(TRACKER_SETTINGS)) {
        const choices = {
            colorScheme: {
                classic: "Classic",
                midnight: "Midnight",
                forest: "Forest",
                crimson: "Crimson",
                royal: "Royal",
                desert: "Desert",
                monochrome: "Monochrome"
            },

            alignment: {
                left: "Left",
                center: "Center",
                right: "Right"
            },

            vertical: {
                bottom: "Bottom",
                top: "Top"
            },

            font: {
                Signika: "Signika",
                Arial: "Arial",
                Roboto: "Roboto",
                Georgia: "Georgia",
                monospace: "Monospace",
                serif: "Serif"
            },

            fontSize: {
                10: "10px",
                11: "11px",
                12: "12px",
                13: "13px",
                14: "14px",
                15: "15px",
                16: "16px"
            },

            titleSize: {
                11: "11px",
                12: "12px",
                13: "13px",
                14: "14px",
                15: "15px",
                16: "16px",
                18: "18px",
                20: "20px"
            }
        }[key];

        game.settings.register(MODULE_ID, key, {
            name: definition.name,
            hint: definition.hint || "Customize your Sword World Combat tracker.",
            scope: "client",
            config: true,
            type: definition.type,
            default: definition.default,
            ...(choices ? { choices } : {}),
            ...(definition.range ? { range: definition.range } : {}),
            onChange: () => applyTrackerSettings()
        });
    }
}

/* =========================================
   APPLY TRACKER SETTINGS
   ========================================= */

function getTrackerSetting(key) {
    try {
        return game.settings.get(MODULE_ID, key);
    } catch (error) {
        return TRACKER_SETTINGS[key]?.default;
    }
}

function applyTrackerSettings() {
    if (!positionBarElement) return;

    const tracker = positionBarElement;
    const css = tracker.style;

    const selectedScheme =
        getTrackerSetting("colorScheme") || "classic";

    const scheme =
        COLOR_SCHEMES[selectedScheme] || COLOR_SCHEMES.classic;

    css.setProperty("--swsc-bg", scheme.background);
    css.setProperty("--swsc-border", scheme.border);
    css.setProperty("--swsc-text", scheme.text);
    css.setProperty("--swsc-muted", scheme.muted || scheme.text);
    css.setProperty("--swsc-title", scheme.title);
    css.setProperty("--swsc-ally", scheme.ally);
    css.setProperty("--swsc-enemy", scheme.enemy);
    css.setProperty("--swsc-skirmish", scheme.skirmish);
    css.setProperty("--swsc-gold", scheme.gold);

    const alignment = getTrackerSetting("alignment");
    const offsetX = Number(getTrackerSetting("offsetX")) || 0;
    const offsetY = Math.max(
        0,
        Number(getTrackerSetting("offsetY")) || 0
    );

    css.left = alignment === "left"
        ? `calc(0% + ${offsetX}px)`
        : alignment === "right"
            ? `calc(100% - ${offsetX}px)`
            : `calc(50% + ${offsetX}px)`;

    css.right = "auto";

    css.transform = alignment === "left"
        ? "none"
        : alignment === "right"
            ? "translateX(-100%)"
            : "translateX(-50%)";

    const vertical = getTrackerSetting("vertical");

    css.top = vertical === "top" ? `${offsetY}px` : "auto";
    css.bottom = vertical === "bottom" ? `${offsetY}px` : "auto";

    css.setProperty(
        "--swsc-font-family",
        String(getTrackerSetting("font") || "Signika")
    );

    css.setProperty(
        "--swsc-font-size",
        `${Number(getTrackerSetting("fontSize")) || 12}px`
    );

    css.setProperty(
        "--swsc-title-size",
        `${Number(getTrackerSetting("titleSize")) || 13}px`
    );

    const uiScale = Math.min(
        140,
        Math.max(70, Number(getTrackerSetting("uiScale")) || 100)
    );

    css.zoom = `${uiScale}%`;
}

/* =========================================
   COMBAT STATE
   ========================================= */

function isCombatStarted() {
    const combat = game.combat;
    if (!combat) return false;

    if (typeof combat.started === "boolean") {
        return combat.started;
    }

    return Number(combat.round || 0) > 0;
}

function refreshCombatAvailability() {
    if (!isCombatStarted()) {
        trackerEnabled = false;
        stopLiveMonitor();

        if (refreshFrame !== null) {
            cancelAnimationFrame(refreshFrame);
            refreshFrame = null;
        }

        positionBarElement?.remove();
        positionBarElement = null;
    } else if (!positionBarElement && trackerEnabled) {
        createPositionBar();
        startLiveMonitor();
    }

    refreshSceneControls();
}

function refreshSceneControls() {
    if (ui.controls?.initialize) {
        ui.controls.initialize();
    }
}

/* =========================================
   TRACKER VISIBILITY
   ========================================= */

function setTrackerEnabled(enabled) {
    if (!isCombatStarted()) {
        trackerEnabled = false;
        positionBarElement?.remove();
        positionBarElement = null;
        stopLiveMonitor();
        refreshSceneControls();
        return;
    }

    trackerEnabled = Boolean(enabled);

    if (trackerEnabled) {
        if (!positionBarElement || !positionBarElement.isConnected) {
            createPositionBar();
        }

        if (positionBarElement) {
            positionBarElement.style.display = "";
        }

        lastPositionSignature = "";
        refreshPositionBar();
        startLiveMonitor();
    } else {
        positionBarElement?.remove();
        positionBarElement = null;
        stopLiveMonitor();

        if (refreshFrame !== null) {
            cancelAnimationFrame(refreshFrame);
            refreshFrame = null;
        }
    }
}

/* =========================================
   FOUNDRY TOKEN CONTROL BUTTON
   ========================================= */

function createTrackerControl() {
    if (!isCombatStarted()) return null;

    return {
        name: CONTROL_TOOL_ID,
        title: "Sword World Combat Tracker",
        icon: "fas fa-swords",
        button: true,
        toggle: true,
        active: trackerEnabled,

        onChange: (event, active) => {
            setTrackerEnabled(active);
        }
    };
}

Hooks.on("getSceneControlButtons", controls => {
    if (!isCombatStarted()) return;

    const tool = createTrackerControl();
    if (!tool) return;

    if (!Array.isArray(controls) && controls.tokens?.tools) {
        controls.tokens.tools[CONTROL_TOOL_ID] = tool;
        return;
    }

    if (Array.isArray(controls)) {
        const tokenControls = controls.find(
            control => control.name === "token"
        );

        if (!tokenControls) return;

        tokenControls.tools ||= [];

        const existingIndex = tokenControls.tools.findIndex(
            existing => existing.name === CONTROL_TOOL_ID
        );

        if (existingIndex >= 0) {
            tokenControls.tools[existingIndex] = tool;
        } else {
            tokenControls.tools.push(tool);
        }
    }
});

/* =========================================
   BATTLEFIELD CONFIGURATION
   ========================================= */

function getBattlefieldConfig() {
    const scene = canvas.scene;
    if (!scene) return null;

    const gridSize = Number(
        canvas.grid?.size || scene.grid?.size || 100
    );

    const sceneWidth = Number(scene.width || 0);
    const sceneHeight = Number(scene.height || 0);

    if (!gridSize || !sceneWidth) return null;

    const totalSquares = Math.max(
        1,
        Math.floor(sceneWidth / gridSize)
    );

    const savedConfig =
        scene.getFlag(MODULE_ID, "battlefieldConfig") || {};

    const metersPerSquare = Math.max(
        0.1,
        Number(savedConfig.metersPerSquare) || 3
    );

    return {
        gridSize,
        sceneWidth,
        sceneHeight,
        totalSquares,
        metersPerSquare,
        totalMeters: totalSquares * metersPerSquare
    };
}

/* =========================================
   LIVE TOKEN COORDINATES
   ========================================= */

function getLiveTokenCoordinates(token) {
    const doc = token.document || token;

    return {
        x: Number.isFinite(token.x) ? token.x : Number(doc.x || 0),
        y: Number.isFinite(token.y) ? token.y : Number(doc.y || 0)
    };
}

function getTokenPosition(token, config) {
    const doc = token.document || token;
    const live = getLiveTokenCoordinates(token);

    const tokenWidth = Number(doc.width || 1) * config.gridSize;
    const tokenCenterX = live.x + tokenWidth / 2;

    const column = Math.round(
        tokenCenterX / config.gridSize - 0.5
    );

    const safeColumn = Math.max(
        0,
        Math.min(config.totalSquares - 1, column)
    );

    return {
        column: safeColumn,
        meters: (safeColumn + 0.5) * config.metersPerSquare,
        x: live.x,
        y: live.y
    };
}

/* =========================================
   TOKEN GRID RANGE
   ========================================= */

function getTokenGridRange(token, config) {
    const doc = token.document || token;
    const position = getLiveTokenCoordinates(token);

    const left = position.x;
    const right =
        position.x + Number(doc.width || 1) * config.gridSize;

    const firstColumn = Math.max(
        0,
        Math.floor(left / config.gridSize)
    );

    const lastColumn = Math.min(
        config.totalSquares - 1,
        Math.max(
            firstColumn,
            Math.ceil(right / config.gridSize) - 1
        )
    );

    return { firstColumn, lastColumn };
}

/* =========================================
   TOKEN FACTION
   ========================================= */

function getTokenFaction(token) {
    const disposition =
        token.document?.disposition ?? token.disposition;

    if (disposition === CONST.TOKEN_DISPOSITIONS.FRIENDLY) {
        return "friendly";
    }

    if (disposition === CONST.TOKEN_DISPOSITIONS.HOSTILE) {
        return "hostile";
    }

    return "neutral";
}

/* =========================================
   COMBATANT COUNTS
   ========================================= */

function getCombatantCounts() {
    const tokens = canvas.tokens?.placeables || [];

    let allies = 0;
    let enemies = 0;

    for (const token of tokens) {
        const faction = getTokenFaction(token);

        if (faction === "friendly") allies++;
        if (faction === "hostile") enemies++;
    }

    return { allies, enemies };
}

/* =========================================
   SKIRMISH ZONE CALCULATION
   ========================================= */

function getSkirmishData(config) {
    const tokens = canvas.tokens?.placeables || [];

    const friendly = tokens.filter(
        token => getTokenFaction(token) === "friendly"
    );

    const hostile = tokens.filter(
        token => getTokenFaction(token) === "hostile"
    );

    const engagedPairs = [];
    const skirmishColumns = new Set();

    let allyRearPosition = null;
    let enemyRearPosition = null;

    for (const friend of friendly) {
        for (const enemy of hostile) {
            const friendRange = getTokenGridRange(friend, config);
            const enemyRange = getTokenGridRange(enemy, config);

            const firstColumn = Math.min(
                friendRange.firstColumn,
                enemyRange.firstColumn
            );

            const lastColumn = Math.max(
                friendRange.lastColumn,
                enemyRange.lastColumn
            );

            const totalSquaresBetween =
                lastColumn - firstColumn + 1;

            if (totalSquaresBetween > 3) continue;

            engagedPairs.push({
                friend,
                enemy,
                firstColumn,
                lastColumn,
                friendRange,
                enemyRange
            });

            for (
                let column = firstColumn;
                column <= lastColumn;
                column++
            ) {
                skirmishColumns.add(column);
            }

            const friendRear =
                friendRange.firstColumn * config.gridSize;

            const enemyRear =
                (enemyRange.lastColumn + 1) * config.gridSize;

            if (
                allyRearPosition === null ||
                friendRear < allyRearPosition
            ) {
                allyRearPosition = friendRear;
            }

            if (
                enemyRearPosition === null ||
                enemyRear > enemyRearPosition
            ) {
                enemyRearPosition = enemyRear;
            }
        }
    }

    return {
        active: engagedPairs.length > 0,
        columns: skirmishColumns,
        allyRearPosition,
        enemyRearPosition
    };
}

/* =========================================
   TRACKER CREATION
   ========================================= */

function createPositionBar() {
    if (!isCombatStarted() || !trackerEnabled) return;

    positionBarElement?.remove();

    const tracker = document.createElement("div");
    tracker.id = TRACKER_ID;

    tracker.innerHTML = `
        <div class="swsc-header">
            <div class="swsc-title">
                Sword World Combat
            </div>

            <button class="swsc-config-button" type="button">
                Configure Battlefield
            </button>

            <div class="swsc-status">
                No Skirmish
            </div>
        </div>

        <div class="swsc-ruler"></div>

        <div class="swsc-footer"></div>
    `;

    document.body.appendChild(tracker);

    tracker.querySelector(".swsc-config-button")
        .addEventListener("click", openBattlefieldConfig);

    positionBarElement = tracker;

    applyTrackerSettings();
    refreshPositionBar();
}

/* =========================================
   TRACKER DISPLAY
   ========================================= */

function refreshPositionBar() {
    if (!trackerEnabled || !isCombatStarted()) return;
    if (!canvas.scene || !canvas.tokens) return;

    if (!positionBarElement || !positionBarElement.isConnected) {
        createPositionBar();
        return;
    }

    const config = getBattlefieldConfig();
    if (!config) return;

    const ruler =
        positionBarElement.querySelector(".swsc-ruler");

    const status =
        positionBarElement.querySelector(".swsc-status");

    const footer =
        positionBarElement.querySelector(".swsc-footer");

    if (!ruler || !status || !footer) return;

    ruler.innerHTML = "";

    const tokens = [...(canvas.tokens.placeables || [])];
    const skirmish = getSkirmishData(config);
    const counts = getCombatantCounts();

    for (
        let column = 0;
        column < config.totalSquares;
        column++
    ) {
        const cell = document.createElement("div");

        cell.className = "swsc-position";
        cell.dataset.column = String(column);

        if (skirmish.columns.has(column)) {
            cell.classList.add("swsc-skirmish-zone");
        }

        const startDistance =
            column * config.metersPerSquare;

        const endDistance =
            (column + 1) * config.metersPerSquare;

        cell.innerHTML = `
            <div class="swsc-distance">
                ${formatDistance(startDistance)}–${formatDistance(endDistance)}m
            </div>
            <div class="swsc-occupants"></div>
        `;

        const occupants =
            cell.querySelector(".swsc-occupants");

        for (const token of tokens) {
            const position = getTokenPosition(token, config);

            if (position.column !== column) continue;

            const tokenElement =
                document.createElement("div");

            const faction = getTokenFaction(token);

            tokenElement.className =
                `swsc-token swsc-${faction}`;

            const tokenName =
                token.document?.name || token.name || "Token";

            tokenElement.textContent = tokenName;
            tokenElement.title = tokenName;

            occupants.appendChild(tokenElement);
        }

        ruler.appendChild(cell);
    }

    const centerMarker = document.createElement("div");

    centerMarker.className = "swsc-center-marker";

    centerMarker.style.left =
        `${config.totalSquares * 55 / 2}px`;

    ruler.appendChild(centerMarker);

    if (skirmish.active) {
        const allyLabel = document.createElement("div");

        allyLabel.className =
            "swsc-zone-label swsc-ally-rear-guard";

        allyLabel.textContent = "Ally Rear Guard";

        allyLabel.style.left =
            `${Math.max(
                0,
                skirmish.allyRearPosition /
                config.gridSize * 55
            )}px`;

        ruler.appendChild(allyLabel);

        const enemyLabel = document.createElement("div");

        enemyLabel.className =
            "swsc-zone-label swsc-enemy-rear-guard";

        enemyLabel.textContent = "Enemy Rear Guard";

        enemyLabel.style.left =
            `${Math.min(
                config.totalSquares * 55,
                skirmish.enemyRearPosition /
                config.gridSize * 55
            )}px`;

        ruler.appendChild(enemyLabel);
    }

    status.textContent = skirmish.active
        ? "Skirmish!"
        : "No Skirmish";

    status.classList.toggle(
        "swsc-skirmish",
        skirmish.active
    );

    footer.innerHTML = `
        <span class="swsc-ally-count">
            Allies: ${counts.allies}
        </span>
        <span class="swsc-count-divider">|</span>
        <span class="swsc-enemy-count">
            Enemies: ${counts.enemies}
        </span>
    `;
}

function formatDistance(value) {
    return Number(value.toFixed(2)).toString();
}

/* =========================================
   CONFIGURATION POPUP
   ========================================= */

function openBattlefieldConfig() {
    if (!isCombatStarted() || !trackerEnabled) return;

    const config = getBattlefieldConfig();

    if (!config) {
        ui.notifications.warn(
            "The current scene dimensions could not be read."
        );
        return;
    }

    const content = `
        <form class="swsc-config-form">
            <p>
                The following values were detected from the current Foundry scene.
            </p>

            <div class="swsc-config-preview">
                <div><strong>Scene width:</strong> ${config.sceneWidth}px</div>
                <div><strong>Scene height:</strong> ${config.sceneHeight}px</div>
                <div><strong>Grid size:</strong> ${config.gridSize}px</div>
                <div><strong>Horizontal squares:</strong> ${config.totalSquares}</div>
                <div><strong>Total battlefield length:</strong> ${formatDistance(config.totalMeters)}m</div>
            </div>

            <div class="form-group">
                <label for="swsc-meters-per-square">
                    Meters per square
                </label>

                <input
                    id="swsc-meters-per-square"
                    name="metersPerSquare"
                    type="number"
                    min="0.1"
                    step="0.1"
                    value="${config.metersPerSquare}"
                    required
                />
            </div>

            <p class="notes">
                A skirmish requires both sides to occupy a total span
                of three horizontal grid squares or fewer.
            </p>
        </form>
    `;

    new Dialog({
        title: "Configure Battlefield",
        content,

        buttons: {
            save: {
                label: "Save Configuration",

                callback: async html => {
                    const metersPerSquare = Number(
                        html.find(
                            'input[name="metersPerSquare"]'
                        ).val()
                    );

                    if (
                        !Number.isFinite(metersPerSquare) ||
                        metersPerSquare <= 0
                    ) {
                        ui.notifications.warn(
                            "Enter a valid distance greater than zero."
                        );
                        return;
                    }

                    await canvas.scene.setFlag(
                        MODULE_ID,
                        "battlefieldConfig",
                        { metersPerSquare }
                    );

                    lastPositionSignature = "";
                    refreshPositionBar();

                    ui.notifications.info(
                        "Battlefield configuration saved."
                    );
                }
            },

            cancel: {
                label: "Cancel"
            }
        },

        default: "save"

    }, {
        width: 420
    }).render(true);
}

/* =========================================
   LIVE POSITION MONITOR
   ========================================= */

function getPositionSignature() {
    const tokens = canvas.tokens?.placeables || [];

    return tokens.map(token => {
        const doc = token.document || token;
        const position = getLiveTokenCoordinates(token);

        return [
            doc.id,
            position.x.toFixed(2),
            position.y.toFixed(2),
            doc.width,
            doc.height,
            doc.disposition
        ].join(":");

    }).join("|");
}

function monitorTokenPositions() {
    if (!trackerEnabled || !isCombatStarted()) return;
    if (!canvas.scene || !canvas.tokens) return;

    const currentSignature = getPositionSignature();

    if (currentSignature === lastPositionSignature) return;

    lastPositionSignature = currentSignature;
    schedulePositionRefresh();
}

/* =========================================
   FRAME-BASED REFRESH
   ========================================= */

function schedulePositionRefresh() {
    if (!trackerEnabled || !isCombatStarted()) return;
    if (refreshFrame !== null) return;

    refreshFrame = requestAnimationFrame(() => {
        refreshFrame = null;

        if (!trackerEnabled || !isCombatStarted()) return;

        refreshPositionBar();
    });
}

/* =========================================
   LIVE MONITOR START / STOP
   ========================================= */

function startLiveMonitor() {
    stopLiveMonitor();

    if (!trackerEnabled || !isCombatStarted()) return;

    const ticker = canvas.app?.ticker;
    if (!ticker) return;

    lastPositionSignature = getPositionSignature();

    ticker.add(monitorTokenPositions);
    tickerMonitorActive = true;
}

function stopLiveMonitor() {
    if (tickerMonitorActive && canvas.app?.ticker) {
        canvas.app.ticker.remove(monitorTokenPositions);
    }

    tickerMonitorActive = false;
}

/* =========================================
   FOUNDRY HOOKS
   ========================================= */

Hooks.once("init", () => {
    registerTrackerSettings();
});

Hooks.once("ready", () => {
    applyTrackerSettings();

    console.log(
        "Sword World Standard Combat | Ready"
    );
});

Hooks.on("canvasReady", () => {
    if (isCombatStarted()) {
        trackerEnabled = true;
        createPositionBar();
        startLiveMonitor();
    } else {
        trackerEnabled = false;
        positionBarElement?.remove();
        positionBarElement = null;
        stopLiveMonitor();
    }

    refreshSceneControls();
});

Hooks.on("canvasTearDown", () => {
    stopLiveMonitor();

    if (refreshFrame !== null) {
        cancelAnimationFrame(refreshFrame);
        refreshFrame = null;
    }

    positionBarElement?.remove();
    positionBarElement = null;

    lastPositionSignature = "";
});

Hooks.on("createCombat", refreshCombatAvailability);
Hooks.on("deleteCombat", refreshCombatAvailability);
Hooks.on("updateCombat", refreshCombatAvailability);

Hooks.on("createToken", () => {
    lastPositionSignature = "";
    schedulePositionRefresh();
});

Hooks.on("deleteToken", () => {
    lastPositionSignature = "";
    schedulePositionRefresh();
});

Hooks.on("updateToken", () => {
    lastPositionSignature = "";
    schedulePositionRefresh();
});

Hooks.on("updateScene", scene => {
    if (scene.id === canvas.scene?.id) {
        lastPositionSignature = "";
        schedulePositionRefresh();
    }
});
