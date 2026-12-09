import { runCredentialCommand } from "./credentialCommand";

let queue = Promise.resolve();
self.onconnect = ({ ports: [port] }) => {
  port.onmessage = ({ data: { id, command, csrfToken, input } }) => {
    queue = queue
      .then(async () => {
        try {
          const value = await runCredentialCommand(command, csrfToken, input);
          port.postMessage({ id, value });
        } catch (error) {
          port.postMessage({
            id,
            error: {
              message: error.message,
              status: error.status,
              code: error.code,
            },
          });
        }
      })
      .catch(() => {});
  };
};
