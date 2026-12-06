/**
 * Configurações do Firebase e serviços de mídia — Trio da Confusão.
 * Versão HTML / CSS / JS convencional (sem build, pronta para GitHub Pages).
 *
 * IMPORTANTE DE SEGURANÇA:
 * - A chave da equipe (SECRET_KEY) NÃO fica em texto puro aqui — apenas o hash SHA-256 dela.
 * - O controle real de escrita dos admins é protegido pelo Firebase Auth + database.rules.json.
 * - Se quiser trocar a chave de equipe depois, gere o novo SHA-256 e substitua TEAM_KEY_SHA256.
 */

export const firebaseConfig = {
  apiKey: 'AIzaSyDd4ZIyPIoJJCHCPeeUIChaEsNSBMLpVgA',
  authDomain: 'vlog-8a75f.firebaseapp.com',
  databaseURL: 'https://vlog-8a75f-default-rtdb.firebaseio.com',
  projectId: 'vlog-8a75f',
  storageBucket: 'vlog-8a75f.firebasestorage.app',
  messagingSenderId: '1063952650353',
  appId: '1:1063952650353:web:25f37c51b49daeaf81cbd0',
  measurementId: 'G-GRM2E926W3',
};

export const CLOUD_CONFIG = {
  giphyApiKey: '5Eir9BLVUppJQLNQTNH9K2KHzcblnVJl',
  imgbbApiKey: '1fd4d8fc1d8b3f9bb172de4e42dabe37',
  cloudinaryCloud: 'ddeahu7n2',
  cloudinaryPreset: 'vqa17svu',
};

// Hash SHA-256 da SECRET_KEY da equipe (usado apenas na aba "Primeiro acesso" dos 3 admins)
export const TEAM_KEY_SHA256 =
  'd396ed1ce6a108e90e52773d3831bda8518282d7916621de769f54375666bc0f';

// Versão do Firebase JS SDK carregada via CDN oficial do Google (ESM)
export const FIREBASE_SDK_VERSION = '11.4.0';
