// content.js - Aviator UI Monitoring Logic

// --- Configuration: CSS Selectors ---
// These selectors are configured for tbgameloader.com
const SELECTORS = {
    // The main container for the list of players/bets.
    playerListContainer: 'div[data-title="All Bets"] div.scroll-y',

    // An individual player/bet entry within the list container.
    playerEntry: 'div.bet-item',

    // The element that indicates a player has cashed out.
    cashOutIndicator: 'div.bubble-multiplier',

    // The main game multiplier element (rendered on canvas, not used for round detection).
    mainMultiplier: 'div.stage-canvas',

    // A selector to get the top 10 players.
    topPlayers: 'div[data-title="All Bets"] div.scroll-y > div.bet-item:nth-child(-n+10)',
};

// --- State Management ---
// Use a Set to track players who have cashed out in the CURRENT round.
// A Set automatically handles uniqueness.
let cashedOutPlayersInRound = new Set();
let isRoundActive = true; // Assume a round is active on script injection

/**
 * Logs the trigger action to the console.
 */
function triggerAction() {
    // The main multiplier is on a canvas, so we can't read its value.
    const currentMultiplier = 'N/A (Canvas)';

    console.log({
        timestamp: new Date().toISOString(),
        event: "ACTION TRIGGERED",
        reason: "3 out of the Top 10 players have cashed out.",
        cashedOutCount: cashedOutPlayersInRound.size,
        currentMultiplier: currentMultiplier
    });

    // To prevent re-triggering in the same round, we can disable further checks.
    isRoundActive = false;
    console.log("--- Monitoring paused for this round. Waiting for reset. ---");
}

/**
 * Resets the state for a new game round.
 */
function resetForNewRound() {
    // Only reset if the previous round was considered active or had triggered.
    if (cashedOutPlayersInRound.size > 0 || !isRoundActive) {
        console.log(`%c--- NEW ROUND DETECTED ---`, 'color: #00ff00; font-weight: bold;');
        console.log(`Resetting state. Previous round had ${cashedOutPlayersInRound.size} cash-outs.`);
        cashedOutPlayersInRound.clear();
        isRoundActive = true;
    }
}

/**
 * The core logic to check the state of the top 10 players.
 */
function checkPlayerList() {
    if (!isRoundActive) {
        return; // Don't check if the round is considered over or has triggered
    }

    const top10Players = document.querySelectorAll(SELECTORS.topPlayers);

    top10Players.forEach((playerEl, index) => {
        // A unique identifier for the player. The index is a simple but effective way.
        const playerID = `player-${index}`;

        // If this player is already marked as cashed out for this round, skip.
        if (cashedOutPlayersInRound.has(playerID)) {
            return;
        }

        // Check for the visual cue that the player has cashed out.
        const cashedOutEl = playerEl.querySelector(SELECTORS.cashOutIndicator);
        if (cashedOutEl && cashedOutEl.textContent.trim() !== '') {
            console.log(`Player ${index + 1} has cashed out at ${cashedOutEl.textContent.trim()}`);
            cashedOutPlayersInRound.add(playerID);

            // Check if the trigger condition is met.
            if (cashedOutPlayersInRound.size >= 3) {
                triggerAction();
            }
        }
    });
}

// --- Observers Setup ---

/**
 * Observes the player list for any changes (players added/removed, statuses updated).
 * This observer now also handles round detection.
 */
const playerListObserver = new MutationObserver((mutations) => {
    // A new round is detected if the list of visible cashed-out players is cleared
    // while our state still remembers players from the previous round.
    const cashedOutElements = document.querySelectorAll(`${SELECTORS.playerEntry} ${SELECTORS.cashOutIndicator}`);
    if (cashedOutElements.length === 0 && (cashedOutPlayersInRound.size > 0 || !isRoundActive)) {
        resetForNewRound();
    }

    // Any change in the list should trigger a re-evaluation of the top 10 players.
    checkPlayerList();
});


// --- Initialization ---

function startMonitoring() {
    const playerListContainer = document.querySelector(SELECTORS.playerListContainer);

    if (!playerListContainer) {
        console.error(
            `%cAviator Monitor: SETUP REQUIRED`,
            'color: #ff0000; font-weight: bold; font-size: 14px;',
            `\nCould not find the player list container element on the page. Please update the 'playerListContainer' selector in the content.js file.`
        );
        return; // Stop execution if elements aren't found
    }

    console.log("Aviator Monitor: Found target elements. Starting observers.");

    // Start observing the player list for cash-outs and round resets
    playerListObserver.observe(playerListContainer, {
        childList: true,
        subtree: true
    });

    // Perform an initial check in case the script loads mid-round
    checkPlayerList();
}

// Start the whole process once the DOM is ready
window.addEventListener('DOMContentLoaded', startMonitoring);