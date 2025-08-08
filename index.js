const express = require('express');
const Ably = require('ably');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
app.use(cors());
app.use(bodyParser.json());

const ably = new Ably.Realtime('tPnWpw.QY6uEQ:k0HEYWS4nwdK_SDkrQumrC9bVaYYxfAXdaME4RpJ6ng');

// tid8 disponibles:
// const tid8 = '36256694'; // Kiosk 1 (Malqa 1) - 3625669477581111
// const tid8 = '36256693'; // Kiosk 2 (Malqa 1) - 3625669377581111
const tid8 = '36256696';    // Only Kiosk (Malqa 2) - 3625669677581111 <-- ACTIVO

const productionWebhook = 'https://ksa.api.maestropizza.com/api/foodics';

const kiosks = {}; // { kioskId: webhookUrl }

// 1. Endpoint para kiosco iniciar transacción
app.post('/transactions/initiate', async (req, res) => {
  const { amount, kioskId } = req.body;

  // Guardar webhook del kiosco (simulado)
  kiosks[kioskId] = req.body.webhookUrl || productionWebhook;

  // Publicar evento al canal del terminal
  const channel = ably.channels.get(`pico-terminals.${tid8}`);
  await channel.publish('transaction', { amount, kioskId });

  res.json({ status: 'Enviado al terminal por Ably', tid8 });
});

// 2. Endpoint para terminal enviar respuesta (simulación)
app.post('/terminals/:tid8/response', async (req, res) => {
  const { tid8 } = req.params;
  const { kioskId, result } = req.body;
  const webhookUrl = kiosks[kioskId];

  if (!webhookUrl) {
    return res.status(404).json({ error: 'Kiosco no registrado' });
  }

  // Publicar respuesta al canal del servidor
  const channel = ably.channels.get(`pico-server.${tid8}`);
  await channel.publish('terminal-response', { kioskId, result });

  // Simulación de webhook al kiosco
  console.log(`Enviando resultado al kiosco ${kioskId} en ${webhookUrl}:`, result);

  res.json({ status: 'Respuesta enviada al kiosco' });
});

app.listen(3000, () => {
  console.log('Pay Server corriendo en http://localhost:3000');
});