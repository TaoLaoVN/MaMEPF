/**
 * License gate. The offline app calls this once at startup.
 * It always allows use until a server check is connected.
 * A later version can store an expiry locally and only require the network to renew it.
 */
export async function assertAllowed(): Promise<void> {
  return;
}
