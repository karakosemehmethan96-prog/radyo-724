
import { Client, GatewayIntentBits, SlashCommandBuilder } from '@jubbio/core';
import {
  joinVoiceChannel,
  createAudioPlayer,
  createAudioResourceFromUrl,
  getVoiceConnection
} from '@jubbio/voice';

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates
  ]
});

const players = new Map();

client.once('ready', async () => {
  console.log('RADYO 7/24 aktif!');

  await client.rest.registerGlobalCommands([
    new SlashCommandBuilder()
      .setName('radyo')
      .setDescription('Canlı radyo yayını başlat')
      .addStringOption(option =>
        option.setName('url')
          .setDescription('Radyo yayın adresi')
          .setRequired(true)
      ).toJSON(),

    new SlashCommandBuilder()
      .setName('durdur')
      .setDescription('Radyo yayınını durdur')
      .toJSON()
  ]);
});

client.on('interactionCreate', async interaction => {
  if (!interaction.isCommand()) return;

  const guildId = interaction.guildId;

  if (interaction.commandName === 'radyo') {
    const channelId = interaction.member?.voice?.channelId;
    const url = interaction.options.getString('url', true);

    if (!channelId) {
      return interaction.reply('Önce ses kanalına gir!');
    }

    await interaction.deferReply();

    try {
      let connection = getVoiceConnection(guildId);

      if (!connection) {
        connection = joinVoiceChannel({
          channelId,
          guildId,
          adapterCreator: client.voice.adapters.get(guildId)
        });
      }

      let player = players.get(guildId);

      if (!player) {
        player = createAudioPlayer();
        players.set(guildId, player);
        connection.subscribe(player);
      }

      player.play(createAudioResourceFromUrl(url));

      await interaction.editReply('📻 Radyo yayını başladı!');
    } catch (error) {
      await interaction.editReply('Yayın hatası: ' + error.message);
    }
  }

  if (interaction.commandName === 'durdur') {
    players.get(guildId)?.stop();
    await interaction.reply('Radyo durduruldu.');
  }
});

client.login(process.env.BOT_TOKEN);

