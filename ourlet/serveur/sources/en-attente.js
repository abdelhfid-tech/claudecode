// Sources prévues mais qui demandent un compte et des clés que l'on n'a pas encore.
// Elles apparaissent dans l'app avec l'état « en attente de clés » ; les brancher
// revient à écrire chercher() comme dans google-shopping.js.

export const amazon = {
  id: 'amazon',
  nom: 'Amazon',
  // Amazon Partenaires : l'API produits (Creators API, ex-PA-API) ne s'ouvre qu'après
  // les premières ventes. Variables prévues : AMAZON_ACCESS_KEY, AMAZON_SECRET_KEY, AMAZON_TAG.
  configuree: () => Boolean(process.env.AMAZON_ACCESS_KEY && process.env.AMAZON_SECRET_KEY && process.env.AMAZON_TAG),
  chercher: async () => { throw new Error('connecteur Amazon à écrire une fois les clés obtenues'); },
};

export const aliexpress = {
  id: 'aliexpress',
  nom: 'AliExpress',
  // AliExpress Portals (affiliation) : API aliexpress.affiliate.product.query, signée avec
  // ALIEXPRESS_APP_KEY et ALIEXPRESS_APP_SECRET ; elle renvoie directement des liens suivis.
  configuree: () => Boolean(process.env.ALIEXPRESS_APP_KEY && process.env.ALIEXPRESS_APP_SECRET),
  chercher: async () => { throw new Error('connecteur AliExpress à écrire une fois les clés obtenues'); },
};
