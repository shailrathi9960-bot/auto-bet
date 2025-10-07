// content.js - Aviator UI Monitoring Logic

// --- Configuration: CSS Selectors (assumed based on screenshot) ---
// These selectors are placeholders and would need to be adjusted for the actual site.
const SELECTORS = {
    // Container for the "All Bets" list
    playerListContainer: 'div.all-bets-list', // Assuming a wrapping div
    // Individual player rows within the list
    playerEntry: 'div.player-entry', // Assuming each player is in a div
    // The element that appears when a player has cashed out (contains e.g., "1.85x")
    cashOutIndicator: 'div.cash-out-multiplier',
    // The main game multiplier element
    mainMultiplier: 'div.main-multiplier', // Assuming a div for the big multiplier
    // A selector to target the top 10 players specifically.
    // This assumes a flat list structure. If nested, this would need adjustment.
    topPlayers: 'div.all-bets-list > div.player-entry:nth-child(-n+10)'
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
    const multiplierEl = document.querySelector(SELECTORS.mainMultiplier);
    const currentMultiplier = multiplierEl ? multiplierEl.textContent.trim() : 'N/A';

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
 * Observes the main multiplier for changes, specifically looking for a reset.
 */
const multiplierObserver = new MutationObserver((mutations) => {
    for (let mutation of mutations) {
        // A simple way to detect a new round is to see if the multiplier resets.
        // The value "1.00" is an assumption for the reset value.
        if (mutation.target.textContent.includes('1.00')) {
            resetForNewRound();
            // After a reset, we should immediately check the player list
            // in case some bets are placed and cashed out very quickly.
            checkPlayerList();
        }
    }
});

/**
 * Observes the player list for any changes (players added/removed, statuses updated).
 */
const playerListObserver = new MutationObserver((mutations) => {
    // Any change in the list (new players, players leaving, DOM updates)
    // should trigger a re-evaluation of the top 10 players.
    checkPlayerList();
});


// --- Initialization ---

function startMonitoring() {
    const playerListContainer = document.querySelector(SELECTORS.playerListContainer);
    const mainMultiplier = document.querySelector(SELECTORS.mainMultiplier);

    if (!playerListContainer || !mainMultiplier) {
        console.warn("Aviator Monitor: Could not find required elements on the page. Retrying in 3 seconds...");
        setTimeout(startMonitoring, 3000);
        return;
    }

    console.log("Aviator Monitor: Found target elements. Starting observers.");

    // Start observing the multiplier for round resets
    multiplierObserver.observe(mainMultiplier, {
        childList: true,
        subtree: true,
        characterData: true
    });

    // Start observing the player list for cash-outs
    playerListObserver.observe(playerListContainer, {
        childList: true,
        subtree: true
    });

    // Perform an initial check in case the script loads mid-round
    checkPlayerList();
}

// Start the whole process once the window is loaded
window.addEventListener('load', startMonitoring);