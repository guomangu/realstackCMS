export async function launchImageLibraryAsync(): Promise<never> {
  throw new Error('Image picker calls must be mocked explicitly in tests.');
}
