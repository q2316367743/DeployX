export async function deployRecordStop(recordId: string): Promise<void> {
  return window.deployAPI.stop(recordId)
}
