import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import os from 'os';

export function isGitHubUrl(input) {
  return /^https?:\/\/(www\.)?github\.com\/[\w-]+\/[\w.-]+/.test(input) ||
         /^git@github\.com:[\w-]+\/[\w.-]+/.test(input);
}

export function extractRepoInfo(url) {
  // Handle HTTPS URLs
  let match = url.match(/github\.com[/:]([^/]+)\/([^/.]+)/);
  if (match) {
    return { owner: match[1], repo: match[2].replace(/\.git$/, '') };
  }
  return null;
}

export async function cloneGitHubRepo(url) {
  const repoInfo = extractRepoInfo(url);
  if (!repoInfo) {
    throw new Error('Invalid GitHub URL');
  }
  
  // Create temp directory
  const tempDir = path.join(os.tmpdir(), `readme-gen-${Date.now()}`);
  fs.mkdirSync(tempDir, { recursive: true });
  
  try {
    // Clone with depth 1 for speed
    execSync(`git clone --depth 1 "${url}" "${tempDir}"`, {
      stdio: 'pipe',
      timeout: 60000 // 60 second timeout
    });
    
    return tempDir;
  } catch (err) {
    // Clean up on failure
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {}
    throw new Error(`Failed to clone repository: ${err.message}`);
  }
}

export function cleanupTemp(tempDir) {
  try {
    fs.rmSync(tempDir, { recursive: true, force: true });
  } catch {}
}
