/**
 * AI feature toggles per entity.
 * Set to true to show "Foto scannen" button in the create/edit dialog.
 * The agent can change these values — all other AI files are pre-generated.
 */

export const AI_PHOTO_SCAN: Record<string, boolean> = {
  LebensmittelStammdaten: true,
  ZutatenMitNaehrwerten: true,
  NaehrwertAnalyse: true,
};

export const AI_PHOTO_LOCATION: Record<string, boolean> = {
  LebensmittelStammdaten: false,
  ZutatenMitNaehrwerten: false,
  NaehrwertAnalyse: false,
};