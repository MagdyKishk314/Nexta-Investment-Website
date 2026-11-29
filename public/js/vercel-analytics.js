/* Vercel Web Analytics - initialized for vanilla JavaScript/HTML project */
(function() {
  'use strict';
  
  // Load Vercel Analytics via dynamic import
  // The @vercel/analytics package provides web vitals and page view tracking
  if (typeof window !== 'undefined') {
    // Initialize Vercel Analytics
    // For production deployments on Vercel, analytics are automatically enabled
    // This script loads the Vercel Analytics tracking code
    
    // Create the analytics initialization
    window.va = window.va || function () {
      (window.vaq = window.vaq || []).push(arguments);
    };
    
    // Load the Vercel Analytics script
    var script = document.createElement('script');
    script.defer = true;
    script.src = '/_vercel/insights/script.js';
    document.head.appendChild(script);
  }
})();
