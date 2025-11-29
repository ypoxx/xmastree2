/**
 * Christmas Tree Display - Main Display Logic
 * Handles rendering tree with photo ornaments and animations
 */

let currentPhotoData = null;
let pollInterval = null;

/**
 * Initialize the tree display
 */
async function initTreeDisplay() {
    try {
        await loadAndRenderTree();
        startPolling();
    } catch (error) {
        console.error('Error initializing tree display:', error);
        showError('Fehler beim Laden des Weihnachtsbaums');
    }
}

/**
 * Load photo data and render the tree
 */
async function loadAndRenderTree() {
    const photoData = await loadPhotoData();

    // Check if data has changed
    if (JSON.stringify(photoData) !== JSON.stringify(currentPhotoData)) {
        const isNewPhoto = currentPhotoData && photoData.photos.length > currentPhotoData.photos.length;
        currentPhotoData = photoData;
        renderTree(photoData, isNewPhoto);
        updateMetadata(photoData.metadata);
    }
}

/**
 * Load photo data from JSON file or localStorage
 * @returns {Promise<Object>} Photo data
 */
async function loadPhotoData() {
    let jsonData = null;
    let localData = null;

    // Try to load from JSON file
    try {
        const response = await fetch('./data/photos.json?t=' + Date.now());
        if (response.ok) {
            jsonData = await response.json();
        }
    } catch (error) {
        console.log('Could not load from JSON file:', error.message);
    }

    // Try to load from localStorage
    try {
        const stored = localStorage.getItem('treePhotoData');
        if (stored) {
            localData = JSON.parse(stored);
        }
    } catch (error) {
        console.log('Could not load from localStorage:', error.message);
    }

    // Use the data source with more photos, or localStorage if both have same count
    let photoData = null;
    if (!jsonData && !localData) {
        // No data found, return empty structure
        photoData = {
            photos: [],
            metadata: {
                totalCount: 0,
                maxPhotos: 135,
                lastUpdated: new Date().toISOString()
            }
        };
    } else if (!jsonData) {
        photoData = localData;
    } else if (!localData) {
        photoData = jsonData;
    } else {
        // Both exist, use the one with more photos (or newer timestamp)
        if (localData.photos.length > jsonData.photos.length) {
            photoData = localData;
            console.log('Using localStorage data (more photos)');
        } else if (localData.photos.length === jsonData.photos.length) {
            const localTime = new Date(localData.metadata.lastUpdated).getTime();
            const jsonTime = new Date(jsonData.metadata.lastUpdated).getTime();
            photoData = localTime > jsonTime ? localData : jsonData;
        } else {
            photoData = jsonData;
        }
    }

    return photoData;
}

/**
 * Render the complete tree with photos
 * @param {Object} photoData - Photo data from JSON
 * @param {boolean} isNewPhoto - Whether a new photo was just added
 */
function renderTree(photoData, isNewPhoto = false) {
    const container = document.getElementById('tree-container');
    if (!container) return;

    // Clear existing content
    container.innerHTML = '';

    // Generate sphere grid (136 total spheres)
    const spherePositions = generateSphereGrid(MAX_ROWS);
    const totalSpheres = spherePositions.length;

    // Generate seed for shuffling (date + reload timestamp for reordering on reload)
    const seed = getTodaySeed() + Date.now();

    // Shuffle photos to sphere positions
    const photoMapping = shufflePhotosToSpheres(photoData.photos, totalSpheres, seed);

    // Create tree container with proper sizing
    const treeWrapper = document.createElement('div');
    treeWrapper.className = 'sphere-tree';

    // Render all spheres
    spherePositions.forEach((position) => {
        const photo = photoMapping[position.index];
        const sphere = createSphere(position, photo, seed, isNewPhoto);
        treeWrapper.appendChild(sphere);
    });

    container.appendChild(treeWrapper);
}

/**
 * Create a sphere element (with photo or placeholder)
 * @param {Object} position - Position data {index, row, col, x, y, isTopStar}
 * @param {Object|null} photo - Photo data (null if empty)
 * @param {number} seed - Seed for placeholder icon selection
 * @param {boolean} isNewPhoto - Whether this tree has a new photo
 * @returns {HTMLElement} Sphere element
 */
function createSphere(position, photo, seed, isNewPhoto = false) {
    const sphere = document.createElement('div');
    sphere.className = 'sphere';

    // Position sphere
    sphere.style.left = `${position.x}px`;
    sphere.style.top = `${position.y}px`;

    // Handle top star specially
    if (position.isTopStar) {
        sphere.classList.add('sphere-star');
        sphere.innerHTML = '<div class="sphere-star-icon">⭐</div>';
        return sphere;
    }

    // Add animation for new photos
    if (isNewPhoto && photo) {
        sphere.classList.add('sphere-new');
    }

    if (photo) {
        // Sphere with photo
        sphere.classList.add('sphere-photo');

        const img = document.createElement('img');
        img.src = photo.imageData;
        img.alt = 'Team member';
        img.className = 'sphere-image';

        // Alternating gold/silver border
        const border = document.createElement('div');
        border.className = position.index % 2 === 0 ? 'sphere-border-gold' : 'sphere-border-silver';

        sphere.appendChild(img);
        sphere.appendChild(border);
    } else {
        // Empty sphere with placeholder icon
        sphere.classList.add('sphere-empty');

        const icon = document.createElement('div');
        icon.className = 'sphere-placeholder-icon';
        icon.textContent = getPlaceholderIcon(position.index, seed);

        sphere.appendChild(icon);
    }

    return sphere;
}

/**
 * Update metadata display
 * @param {Object} metadata - Metadata from JSON
 */
function updateMetadata(metadata) {
    const countElement = document.getElementById('photo-count');
    const lastUpdateElement = document.getElementById('last-update');

    if (countElement) {
        countElement.textContent = `${metadata.totalCount} / ${metadata.maxPhotos} Fotos`;
    }

    if (lastUpdateElement && metadata.lastUpdated) {
        const date = new Date(metadata.lastUpdated);
        lastUpdateElement.textContent = `Zuletzt aktualisiert: ${formatDate(date.getTime())}`;
    }
}

/**
 * Start polling for new photos
 */
function startPolling() {
    if (pollInterval) {
        clearInterval(pollInterval);
    }

    // Poll every 30 seconds
    pollInterval = setInterval(async () => {
        try {
            await loadAndRenderTree();
        } catch (error) {
            console.error('Error polling for updates:', error);
        }
    }, 30000);
}

/**
 * Stop polling
 */
function stopPolling() {
    if (pollInterval) {
        clearInterval(pollInterval);
        pollInterval = null;
    }
}

/**
 * Show error message
 * @param {string} message - Error message
 */
function showError(message) {
    const container = document.getElementById('tree-container');
    if (!container) return;

    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.textContent = message;
    container.appendChild(errorDiv);
}

/**
 * Handle window resize
 */
function handleResize() {
    if (currentPhotoData) {
        renderTree(currentPhotoData, false);
    }
}

// Debounce resize events
let resizeTimeout;
window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(handleResize, 250);
});

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTreeDisplay);
} else {
    initTreeDisplay();
}

// Cleanup on page unload
window.addEventListener('beforeunload', stopPolling);
