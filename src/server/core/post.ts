import { reddit } from '@devvit/web/server';
import { setMainPostId } from '../comments';

export const createPost = async () => {
  const post = await reddit.submitCustomPost({
    title: 'Vibe Meter — Daily Consensus Game 🎵',
    entry: 'game',
  });
  await setMainPostId(post.id);
  return post;
};
