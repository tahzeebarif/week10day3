const fs = require('fs');

const filesToUpdate = [
  'C:/Users/4brothers/Desktop/healthcareStore/frontend/app/products/page.tsx',
  'C:/Users/4brothers/Desktop/healthcareStore/frontend/components/ChatBot.tsx'
];

filesToUpdate.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');

  // Backgrounds & Surfaces
  content = content.replace(/#f8fdf2/g, 'var(--bg-main)');
  content = content.replace(/#ffffff/g, 'var(--bg-surface)');
  content = content.replace(/#fff/g, 'var(--bg-surface)');
  content = content.replace(/#f0f7e6/g, 'var(--bg-card)');
  content = content.replace(/#f9fafb/g, 'var(--bg-surface)');
  content = content.replace(/#e5e7eb/g, 'var(--border-light)');

  // Text Colors
  content = content.replace(/#1a3a06/gi, '#F8FAFC');
  content = content.replace(/#111827/g, '#F8FAFC');
  content = content.replace(/#374151/g, '#CBD5E1');
  content = content.replace(/#6b7280/g, '#94A3B8');
  content = content.replace(/#9ca3af/g, '#64748B');
  content = content.replace(/#2d5a0e/g, '#F8FAFC');

  // Accents & Gradients
  content = content.replace(/#8bc34a/gi, 'var(--accent-1)');
  content = content.replace(/#6a9e2f/gi, 'var(--accent-2)');
  content = content.replace(/#a0b890/gi, '#64748B');
  content = content.replace(/#6b8f4a/gi, '#94A3B8');

  // RGBA replacements for the green hue
  // 139,195,74 is the old green. We replace with 16,185,129 (Emerald)
  content = content.replace(/139,195,74/g, '16,185,129');
  content = content.replace(/139, 195, 74/g, '16, 185, 129');
  
  // Replace black text colors that were missed
  content = content.replace(/color: 'white'/g, "color: '#F8FAFC'");
  
  // Hardcoded overlays
  content = content.replace(/rgba\(255,255,255,0\.96\)/g, 'rgba(19,27,42,0.85)');
  content = content.replace(/rgba\(255,255,255,0\.8\)/g, 'rgba(19,27,42,0.8)');
  content = content.replace(/rgba\(255,255,255,0\.92\)/g, 'rgba(19,27,42,0.9)');
  content = content.replace(/rgba\(255,255,255,0\.4\)/g, 'rgba(255,255,255,0.1)');
  
  // Specific hero slider gradient
  content = content.replace(/rgba\(91, 153, 40/g, 'rgba(11, 15, 25');
  content = content.replace(/rgba\(103, 161, 50/g, 'rgba(19, 27, 42');
  content = content.replace(/rgba\(106,158,47/g, 'rgba(19,27,42');

  fs.writeFileSync(file, content, 'utf8');
  console.log(`Updated ${file}`);
});
