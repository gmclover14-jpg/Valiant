const { SlashCommandBuilder, AttachmentBuilder } = require('discord.js');
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const https = require('https');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('watermark')
        .setDescription('Add watermark to an image.')
        .addAttachmentOption(option =>
            option.setName('image')
                  .setDescription('The image to watermark')
                  .setRequired(true)
        ),

    run: async ({ interaction }) => {
        const attachment = interaction.options.getAttachment('image');
        if (!attachment || !attachment.contentType.startsWith('image/')) {
            return interaction.reply({ content: 'Please provide a valid image.', ephemeral: true });
        }

        await interaction.deferReply();

        try {
            const imageBuffer = await new Promise((resolve, reject) => {
                https.get(attachment.url, res => {
                    const chunks = [];
                    res.on('data', chunk => chunks.push(chunk));
                    res.on('end', () => resolve(Buffer.concat(chunks)));
                    res.on('error', reject);
                });
            });

            const watermarkPath = path.join(__dirname, 'images', 'watermark.png');
            const watermarkBuffer = fs.readFileSync(watermarkPath);

            const image = sharp(imageBuffer);
            const metadata = await image.metadata();

const watermarkResized = await sharp(watermarkBuffer)
    .resize(metadata.width, metadata.height, { fit: 'cover' })
    .ensureAlpha()
    .modulate({ brightness: 1, saturation: 1 })
    .linear(1, -100)
    .png()
    .toBuffer();

const watermarkedBuffer = await sharp(imageBuffer)
    .ensureAlpha()
    .composite([
        {
            input: watermarkResized,
            blend: 'over',
            opacity: 0.9
        }
    ])
    .png()
    .toBuffer();

            const watermarkedAttachment = new AttachmentBuilder(watermarkedBuffer, { name: 'watermarked.png' });

            await interaction.editReply({ files: [watermarkedAttachment] });
        } catch (err) {
            console.error('Watermark error:', err);
            return interaction.editReply({ content: 'Failed to apply watermark.', ephemeral: true });
        }
    }
};

