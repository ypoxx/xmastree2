/**
 * Sphere-Based Christmas Tree Generator
 * Generates a Christmas tree made entirely of spheres/ornaments arranged in a triangle
 */

const MAX_ROWS = 16; // 1+2+3+...+16 = 136 spheres
const SPHERE_SIZE = 50; // Base sphere diameter in pixels
const SPHERE_SPACING = 10; // Gap between spheres
const PLACEHOLDER_ICONS = ['⭐', '❄️', '✨', '🎄', '🔔', '🎁'];

/**
 * Generate sphere grid positions in triangle formation
 * @param {number} maxRows - Maximum number of rows (default 16)
 * @returns {Array} Array of sphere positions {row, col, x, y}
 */
function generateSphereGrid(maxRows = MAX_ROWS) {
    const positions = [];
    const totalWidth = maxRows * (SPHERE_SIZE + SPHERE_SPACING);
    const totalHeight = maxRows * (SPHERE_SIZE + SPHERE_SPACING);

    let sphereIndex = 0;

    for (let row = 0; row < maxRows; row++) {
        const spheresInRow = row + 1;
        const rowWidth = spheresInRow * (SPHERE_SIZE + SPHERE_SPACING);
        const rowStartX = (totalWidth - rowWidth) / 2;

        for (let col = 0; col < spheresInRow; col++) {
            const x = rowStartX + col * (SPHERE_SIZE + SPHERE_SPACING) + SPHERE_SIZE / 2;
            const y = row * (SPHERE_SIZE + SPHERE_SPACING) + SPHERE_SIZE / 2;

            positions.push({
                index: sphereIndex,
                row,
                col,
                x,
                y,
                isTopStar: row === 0 && col === 0
            });

            sphereIndex++;
        }
    }

    return positions;
}

/**
 * Shuffle photos to sphere positions using seeded random
 * @param {Array} photos - Array of photo objects
 * @param {number} totalSpheres - Total number of spheres in grid
 * @param {number} seed - Seed for random number generator
 * @returns {Array} Array mapping sphere index to photo (null if empty)
 */
function shufflePhotosToSpheres(photos, totalSpheres, seed) {
    const mapping = new Array(totalSpheres).fill(null);

    // Create array of available sphere indices (excluding top star)
    const availableIndices = [];
    for (let i = 1; i < totalSpheres; i++) {
        availableIndices.push(i);
    }

    // Fisher-Yates shuffle with seeded random
    const rng = seededRandom(seed);
    for (let i = availableIndices.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [availableIndices[i], availableIndices[j]] = [availableIndices[j], availableIndices[i]];
    }

    // Assign photos to shuffled positions
    for (let i = 0; i < photos.length && i < availableIndices.length; i++) {
        mapping[availableIndices[i]] = photos[i];
    }

    return mapping;
}

/**
 * Get placeholder icon for empty sphere
 * @param {number} sphereIndex - Index of the sphere
 * @param {number} seed - Seed for consistent icon selection
 * @returns {string} Icon emoji
 */
function getPlaceholderIcon(sphereIndex, seed) {
    // Use seeded random for consistent icon assignment
    const rng = seededRandom(seed + sphereIndex);
    const iconIndex = Math.floor(rng() * PLACEHOLDER_ICONS.length);
    return PLACEHOLDER_ICONS[iconIndex];
}

/**
 * Calculate total number of spheres for given rows
 * @param {number} rows - Number of rows
 * @returns {number} Total spheres (1+2+3+...+rows)
 */
function calculateTotalSpheres(rows) {
    return (rows * (rows + 1)) / 2;
}
