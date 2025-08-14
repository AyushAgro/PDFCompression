import React from 'react';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { FileCheck, Code, Heart, Zap, Shield, Users, Star, Target } from 'lucide-react';

export default function About() {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="text-center py-12">
          <div className="bg-gradient-to-r from-purple-600 to-blue-600 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
            <Heart className="w-12 h-12 text-white" />
          </div>
          
          <h1 className="text-4xl font-bold text-foreground mb-4">About Our PDF Toolkit</h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-3xl mx-auto">
            Built with privacy-first principles to help creators, authors, and professionals work with PDFs without compromising their data.
          </p>
        </div>

        {/* Mission Statement */}
        <div className="bg-card border border-border rounded-xl shadow-sm p-8 mb-12">
          <h2 className="text-2xl font-bold text-center mb-6 text-foreground">Our Mission</h2>
          <p className="text-lg text-muted-foreground text-center max-w-4xl mx-auto">
            To provide professional-grade PDF tools that respect your privacy, work entirely in your browser, 
            and help you create high-quality documents for Amazon KDP, Etsy, print services, and more – all completely free.
          </p>
        </div>

        {/* Features & Values */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
          <div className="bg-card border border-border rounded-lg p-6">
            <Shield className="w-12 h-12 text-green-500 mb-4" />
            <h3 className="text-xl font-semibold mb-3 text-foreground">Privacy First</h3>
            <p className="text-muted-foreground">
              All processing happens locally in your browser. Your files never leave your device, and we can't see or access your data.
            </p>
          </div>
          
          <div className="bg-card border border-border rounded-lg p-6">
            <Zap className="w-12 h-12 text-yellow-500 mb-4" />
            <h3 className="text-xl font-semibold mb-3 text-foreground">Lightning Fast</h3>
            <p className="text-muted-foreground">
              No uploads or downloads. Process your PDFs instantly using cutting-edge browser technology and Web Workers.
            </p>
          </div>
          
          <div className="bg-card border border-border rounded-lg p-6">
            <Code className="w-12 h-12 text-blue-500 mb-4" />
            <h3 className="text-xl font-semibold mb-3 text-foreground">Modern Technology</h3>
            <p className="text-muted-foreground">
              Built with React, TypeScript, PDF.js, and the latest web standards for reliability and performance.
            </p>
          </div>
          
          <div className="bg-card border border-border rounded-lg p-6">
            <Users className="w-12 h-12 text-purple-500 mb-4" />
            <h3 className="text-xl font-semibold mb-3 text-foreground">Creator Focused</h3>
            <p className="text-muted-foreground">
              Designed specifically for authors, designers, and sellers who need professional PDF tools for their business.
            </p>
          </div>
          
          <div className="bg-card border border-border rounded-lg p-6">
            <Star className="w-12 h-12 text-orange-500 mb-4" />
            <h3 className="text-xl font-semibold mb-3 text-foreground">Always Free</h3>
            <p className="text-muted-foreground">
              No subscriptions, no hidden fees, no limits. Professional PDF tools should be accessible to everyone.
            </p>
          </div>
          
          <div className="bg-card border border-border rounded-lg p-6">
            <Target className="w-12 h-12 text-red-500 mb-4" />
            <h3 className="text-xl font-semibold mb-3 text-foreground">Industry Standards</h3>
            <p className="text-muted-foreground">
              Meet the exact requirements for Amazon KDP, Etsy, and professional print services with confidence.
            </p>
          </div>
        </div>

        {/* Our Tools */}
        <div className="bg-card border border-border rounded-xl shadow-sm p-8 mb-12">
          <h2 className="text-2xl font-bold text-center mb-8 text-foreground">What We Offer</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-lg font-semibold mb-4 text-foreground">PDF Editing Suite</h3>
              <ul className="space-y-2 text-muted-foreground">
                <li>• Advanced PDF editor with drag & drop interface</li>
                <li>• Rotate individual pages or entire documents</li>
                <li>• Add custom text overlays with full font control</li>
                <li>• Insert images and watermarks</li>
                <li>• Custom page numbering options</li>
                <li>• Crop and zoom capabilities</li>
              </ul>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-4 text-foreground">Optimization Tools</h3>
              <ul className="space-y-2 text-muted-foreground">
                <li>• Intelligent PDF compression for KDP/Etsy</li>
                <li>• DPI analysis and enhancement</li>
                <li>• File size optimization without quality loss</li>
                <li>• Batch processing capabilities</li>
                <li>• Before/after preview comparisons</li>
                <li>• Format conversion (PDF to images)</li>
              </ul>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-4 text-foreground">Document Management</h3>
              <ul className="space-y-2 text-muted-foreground">
                <li>• Merge multiple PDFs into one document</li>
                <li>• Split PDFs into individual pages</li>
                <li>• Reorder pages with drag & drop</li>
                <li>• Convert PDF pages to high-quality images</li>
                <li>• Multiple output formats (PNG, JPEG, WEBP)</li>
                <li>• Maintain print-ready quality</li>
              </ul>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-4 text-foreground">Professional Features</h3>
              <ul className="space-y-2 text-muted-foreground">
                <li>• 300+ DPI enhancement for print quality</li>
                <li>• Amazon KDP compliance checking</li>
                <li>• Etsy file size optimization</li>
                <li>• Print service compatibility</li>
                <li>• Quality preservation algorithms</li>
                <li>• Professional-grade output</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Technology Stack */}
        <div className="bg-card border border-border rounded-xl shadow-sm p-8 mb-12">
          <h2 className="text-2xl font-bold text-center mb-8 text-foreground">Built With Modern Technology</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="bg-blue-100 dark:bg-blue-900/20 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">⚛️</span>
              </div>
              <h3 className="font-semibold mb-2 text-foreground">React & TypeScript</h3>
              <p className="text-sm text-muted-foreground">Modern, type-safe frontend development</p>
            </div>
            
            <div className="text-center">
              <div className="bg-red-100 dark:bg-red-900/20 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">📄</span>
              </div>
              <h3 className="font-semibold mb-2 text-foreground">PDF.js</h3>
              <p className="text-sm text-muted-foreground">Mozilla's powerful PDF rendering library</p>
            </div>
            
            <div className="text-center">
              <div className="bg-green-100 dark:bg-green-900/20 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">⚡</span>
              </div>
              <h3 className="font-semibold mb-2 text-foreground">Web Workers</h3>
              <p className="text-sm text-muted-foreground">Multi-threaded processing for performance</p>
            </div>
            
            <div className="text-center">
              <div className="bg-purple-100 dark:bg-purple-900/20 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🎨</span>
              </div>
              <h3 className="font-semibold mb-2 text-foreground">Canvas API</h3>
              <p className="text-sm text-muted-foreground">Advanced image processing and rendering</p>
            </div>
          </div>
        </div>

        {/* Why We Built This */}
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 border border-border rounded-xl p-8 mb-12">
          <h2 className="text-2xl font-bold text-center mb-6 text-foreground">Why We Built This</h2>
          <div className="text-center max-w-4xl mx-auto">
            <p className="text-lg text-muted-foreground mb-6">
              We saw creators struggling with expensive PDF tools, unreliable online services that compromise privacy, 
              and complex software that's overkill for simple tasks.
            </p>
            <p className="text-lg text-muted-foreground mb-6">
              Our solution puts you in control: professional results, complete privacy, zero cost, and works right in your browser. 
              Whether you're publishing on Amazon KDP, selling on Etsy, or working with print services, you deserve tools that respect 
              your work and your privacy.
            </p>
            <div className="bg-white dark:bg-gray-800 border border-border rounded-lg p-6 inline-block">
              <p className="text-foreground font-semibold">
                "Professional PDF tools shouldn't cost a fortune or compromise your privacy."
              </p>
            </div>
          </div>
        </div>

        {/* Future Plans */}
        <div className="bg-card border border-border rounded-xl shadow-sm p-8">
          <h2 className="text-2xl font-bold text-center mb-6 text-foreground">What's Next</h2>
          <div className="text-center max-w-3xl mx-auto">
            <p className="text-muted-foreground mb-6">
              We're constantly improving and adding new features based on user feedback. Our roadmap includes:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
                <h3 className="font-semibold text-foreground mb-2">Enhanced Editing</h3>
                <p className="text-sm text-muted-foreground">More advanced editing features and tools</p>
              </div>
              <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
                <h3 className="font-semibold text-foreground mb-2">Better Performance</h3>
                <p className="text-sm text-muted-foreground">Faster processing for large documents</p>
              </div>
              <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-4">
                <h3 className="font-semibold text-foreground mb-2">More Formats</h3>
                <p className="text-sm text-muted-foreground">Support for additional file formats</p>
              </div>
              <div className="bg-orange-50 dark:bg-orange-900/20 rounded-lg p-4">
                <h3 className="font-semibold text-foreground mb-2">Advanced Tools</h3>
                <p className="text-sm text-muted-foreground">Professional features for power users</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <Footer />
    </div>
  );
}
