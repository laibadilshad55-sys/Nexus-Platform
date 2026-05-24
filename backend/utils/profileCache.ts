// utils/profileCache.ts
export const saveProfileToCache = async (userId: string, profile: any) => {
  const cache = await caches.open('profile-cache');
  await cache.put(`/profile/${userId}`, new Response(JSON.stringify(profile)));
};

export const getProfileFromCache = async (userId: string) => {
  const cache = await caches.open('profile-cache');
  const response = await cache.match(`/profile/${userId}`);
  if (response) {
    return await response.json();
  }
  return null;
};