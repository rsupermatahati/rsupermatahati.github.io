#!/usr/bin/env node
/** 
 * Build script for rsupermatahati.github.io
 * Minifies HTML, CSS, and JS files, removes comments,
 * and outputs to /dist directory.
 */
const fs = require('fs');
const path = require('path');
const { minify: htmlMinify } = require('html-minifier-terser');
const CleanCSS = require('clean-css');
const { minify: terserMinify } = require('terser');

const SRC_DIR = path.resolve('.');
const DIST_DIR = path.resolve('./dist');

// HTML minification options
const htmlOptions = {
  collapseWhitespace: true,
  removeComments: true,
  minifyCSS: true,
  minifyJS: true,
  keepClosingSlash: true,
  minifyURLs: true,
};

/** Minify HTML file (async) */
async function minifyHtmlFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  return await htmlMinify(content, htmlOptions);
}

/** Minify CSS file using clean-css (async) */
async function minifyCssFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const minified = new CleanCSS({ level: 2 }).minify(content);
  return minified.styles;
}

/** Minify JS file using terser (async) */
async function minifyJsFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const result = await terserMinify(content, {
    compress: { defaults: true },
    mangle: true,
    format: { comments: false },
  });
  return result.code || content;
}

/** Copy directory recursively (sync) */
function copyDirRecursive(src, dest) {
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

/** Get all HTML files from src (recursive) */
function getHtmlFiles() {
  const files = [];
  function walk(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      // Skip dist and node_modules and .git
      if (entry.name === 'dist' || entry.name === 'node_modules' || entry.name === '.git') continue;
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.name.endsWith('.html')) {
        files.push(fullPath);
      }
    }
  }
  walk(SRC_DIR);
  return files;
}

/** Get all CSS files from src */
function getCssFiles() {
  const files = [];
  function walk(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.name === 'dist' || entry.name === 'node_modules' || entry.name === '.git') continue;
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.name.endsWith('.css')) {
        files.push(fullPath);
      }
    }
  }
  walk(SRC_DIR);
  return files;
}

/** Get all JS files from src */
function getJsFiles() {
  const files = [];
  function walk(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.name === 'dist' || entry.name === 'node_modules' || entry.name === '.git') continue;
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.name.endsWith('.js') && entry.name !== 'build.js') {
        files.push(fullPath);
      }
    }
  }
  walk(SRC_DIR);
  return files;
}

/** Get component HTML files */
function getComponentFiles() {
  const files = [];
  const compDir = path.join(SRC_DIR, 'components');
  if (fs.existsSync(compDir)) {
    function walk(dir) {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(fullPath);
        } else {
          files.push(fullPath);
        }
      }
    }
    walk(compDir);
  }
  return files;
}

/** Main build function */
async function build() {
  console.log('🔨 Starting build...\n');

  // Clean dist directory
  if (fs.existsSync(DIST_DIR)) {
    fs.rmSync(DIST_DIR, { recursive: true, force: true });
  }
  fs.mkdirSync(DIST_DIR, { recursive: true });

  // Copy all static assets (non-html/css/js) recursively, preserving paths
  console.log('📦 Copying static assets...');
  const SKIP_DIRS = new Set(['dist', 'node_modules', '.git']);
  const SKIP_ROOT_FILES = new Set(['build.js', 'package.json', 'package-lock.json', 'README.md', '.gitignore']);

  function copyStaticFiles(srcDir, destDir, isRoot) {
    if (!fs.existsSync(srcDir)) return;
    for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name) || entry.name.startsWith('.')) continue;
        copyStaticFiles(path.join(srcDir, entry.name), path.join(destDir, entry.name), false);
        continue;
      }
      if (isRoot && SKIP_ROOT_FILES.has(entry.name)) continue;
      if (/\.(html|css|js)$/i.test(entry.name)) continue;
      fs.mkdirSync(destDir, { recursive: true });
      const srcFile = path.join(srcDir, entry.name);
      fs.copyFileSync(srcFile, path.join(destDir, entry.name));
      console.log(`  ✓ ${path.relative(SRC_DIR, srcFile)}`);
    }
  }

  copyStaticFiles(SRC_DIR, DIST_DIR, true);

  // Process HTML files
  console.log('\n📄 Minifying HTML files...');
  const htmlFiles = getHtmlFiles();
  for (const file of htmlFiles) {
    try {
      const minified = await minifyHtmlFile(file);
      const relativePath = path.relative(SRC_DIR, file);
      const distPath = path.join(DIST_DIR, relativePath);
      const distDir = path.dirname(distPath);
      if (!fs.existsSync(distDir)) fs.mkdirSync(distDir, { recursive: true });
      fs.writeFileSync(distPath, minified);
      console.log(`  ✓ ${relativePath}`);
    } catch (err) {
      console.error(`  ✗ ${file}: ${err.message}`);
    }
  }

  // Process CSS files
  console.log('\n🎨 Minifying CSS files...');
  const cssFiles = getCssFiles();
  for (const file of cssFiles) {
    try {
      const minified = await minifyCssFile(file);
      const relativePath = path.relative(SRC_DIR, file);
      const distPath = path.join(DIST_DIR, relativePath);
      const distDir = path.dirname(distPath);
      if (!fs.existsSync(distDir)) fs.mkdirSync(distDir, { recursive: true });
      fs.writeFileSync(distPath, minified);
      console.log(`  ✓ ${relativePath}`);
    } catch (err) {
      console.error(`  ✗ ${file}: ${err.message}`);
    }
  }

  // Process JS files
  console.log('\n⚡ Minifying JS files...');
  const jsFiles = getJsFiles();
  for (const file of jsFiles) {
    try {
      const minified = await minifyJsFile(file);
      const relativePath = path.relative(SRC_DIR, file);
      const distPath = path.join(DIST_DIR, relativePath);
      const distDir = path.dirname(distPath);
      if (!fs.existsSync(distDir)) fs.mkdirSync(distDir, { recursive: true });
      fs.writeFileSync(distPath, minified);
      console.log(`  ✓ ${relativePath}`);
    } catch (err) {
      console.error(`  ✗ ${file}: ${err.message}`);
    }
  }

  console.log('\n✅ Build complete!');
  console.log(`   Source: ${SRC_DIR}`);
  console.log(`   Dist:   ${DIST_DIR}`);
}

build().catch(err => {
  console.error('\n❌ Build failed:', err);
  process.exit(1);
});