const MAX_INVITATION_IMAGE_BYTES = 512 * 1024;

function isValidInvitationImage(value) {
  // Empty means use the bundled default invitation photo.
  if (value === "") return true;
  if (typeof value !== "string" || value.length > 700_000) return false;
  const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return false;

  const image = Buffer.from(match[1], "base64");
  return image.length >= 5 && image.length <= MAX_INVITATION_IMAGE_BYTES &&
    image.toString("base64") === match[1] &&
    image[0] === 0xff && image[1] === 0xd8 && image[2] === 0xff &&
    image.at(-2) === 0xff && image.at(-1) === 0xd9;
}

module.exports = { isValidInvitationImage, MAX_INVITATION_IMAGE_BYTES };
