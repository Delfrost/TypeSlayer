import { BOW_RELEASE_FRAME, Player } from './Player.js';
import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('Player', () => {
  let player;
  let scene;
  
  beforeEach(() => {
    // Mock the scene object for testing
    scene = {
      anims: {
        generateFrameNumbers: () => [],
        create: () => {}
      },
      add: {
        existing: () => {},
        tween: () => ({ stop: () => {} })
      }
    };
    
    // Mock the player object at default battle position (400, 500)
    player = new Player(scene, 400, 500);
  });

  describe('attack method should select correct attack based on distance', () => {
    it('should return slash when enemy is within slashRadius', () => {
      // This would test that close enemies trigger slash
      const closeResult = player.attack(400, 300); // if enemy is at (400, 300) which is within 250px radius
      expect(closeResult).toBe('slash');
    });

    it('should return bow when enemy is beyond slashRadius', () => {
      // This tests that far enemies trigger bow
      const farResult = player.attack(700, 100);
      expect(farResult).toBe('bow');
    });
  });

  it('releases linked arrows once each when the bow reaches its release pose', () => {
    player.anims = { timeScale: 1 };
    const first = vi.fn();
    const linked = vi.fn();
    const queued = vi.fn();
    const play = vi.spyOn(player, 'play');

    player.attack(400, 100, first);
    player.attack(400, 100, linked);
    player.perform('cast', queued);
    expect(play).toHaveBeenCalledTimes(1);

    player.releaseMove('bow-shoot-up', BOW_RELEASE_FRAME - 1);
    expect(first).not.toHaveBeenCalled();
    expect(linked).not.toHaveBeenCalled();

    player.releaseMove('bow-shoot-up', BOW_RELEASE_FRAME);
    player.releaseMove('bow-shoot-up', BOW_RELEASE_FRAME + 1);
    expect(first).toHaveBeenCalledExactlyOnceWith('bow');
    expect(linked).toHaveBeenCalledExactlyOnceWith('bow');
    expect(queued).not.toHaveBeenCalled();
  });
});
