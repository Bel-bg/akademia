// Un seul point d'arrêt propre : à l'arrêt du serveur (Render envoie SIGTERM), chaque service vide ses données en attente.
const tasks = [];
let registered = false;

function onShutdown(task) {
  tasks.push(task);
  if (registered) return;
  registered = true;
  for (const signal of ['SIGTERM', 'SIGINT']) {
    process.once(signal, () => {
      void Promise.allSettled(tasks.map((fn) => fn())).finally(() => process.exit(0));
    });
  }
}

module.exports = { onShutdown };
