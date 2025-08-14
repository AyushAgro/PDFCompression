import React from 'react';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { Shield, Lock, FileText, Database, Eye } from 'lucide-react';

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="text-center py-12">
          <div className="bg-gradient-to-r from-blue-600 to-green-600 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
            <Shield className="w-12 h-12 text-white" />
          </div>
          
          <h1 className="text-4xl font-bold text-foreground mb-4">Privacy Policy</h1>
          <p className="text-xl text-muted-foreground mb-8">
            Your privacy is our top priority. Learn how we protect your data.
          </p>
          <p className="text-sm text-muted-foreground">
            Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>

        {/* Key Points */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="bg-card border border-border rounded-lg p-6 text-center">
            <Lock className="w-12 h-12 text-green-500 mx-auto mb-4" />
            <h3 className="font-semibold mb-2">No File Uploads</h3>
            <p className="text-sm text-muted-foreground">All processing happens locally in your browser. Your files never leave your device.</p>
          </div>
          
          <div className="bg-card border border-border rounded-lg p-6 text-center">
            <Eye className="w-12 h-12 text-blue-500 mx-auto mb-4" />
            <h3 className="font-semibold mb-2">No Tracking</h3>
            <p className="text-sm text-muted-foreground">We don't use analytics, cookies, or any tracking mechanisms to monitor your usage.</p>
          </div>
          
          <div className="bg-card border border-border rounded-lg p-6 text-center">
            <Database className="w-12 h-12 text-purple-500 mx-auto mb-4" />
            <h3 className="font-semibold mb-2">No Data Storage</h3>
            <p className="text-sm text-muted-foreground">We don't store, save, or have access to any of your documents or personal information.</p>
          </div>
        </div>

        {/* Privacy Policy Content */}
        <div className="bg-card border border-border rounded-lg p-8">
          <div className="prose prose-gray dark:prose-invert max-w-none">
            <h2 className="text-2xl font-bold mb-6 text-foreground">Our Privacy Commitment</h2>
            
            <section className="mb-8">
              <h3 className="text-xl font-semibold mb-4 text-foreground flex items-center">
                <FileText className="w-5 h-5 mr-2" />
                Information We DON'T Collect
              </h3>
              <ul className="space-y-2 text-muted-foreground">
                <li>• <strong>Your Files:</strong> All PDF processing happens entirely within your browser using Web Workers and client-side JavaScript. No files are uploaded to our servers.</li>
                <li>• <strong>Personal Information:</strong> We don't require accounts, emails, or any personal details to use our services.</li>
                <li>• <strong>Usage Analytics:</strong> We don't track how you use the application, which files you process, or any user behavior.</li>
                <li>• <strong>Device Information:</strong> We don't collect information about your device, browser, or operating system.</li>
                <li>• <strong>Location Data:</strong> We don't access or store any location information.</li>
              </ul>
            </section>

            <section className="mb-8">
              <h3 className="text-xl font-semibold mb-4 text-foreground flex items-center">
                <Lock className="w-5 h-5 mr-2" />
                How Your Data is Protected
              </h3>
              <div className="space-y-4 text-muted-foreground">
                <div>
                  <h4 className="font-medium text-foreground">Client-Side Processing</h4>
                  <p>All PDF editing, compression, DPI analysis, and conversion happens locally in your browser using:</p>
                  <ul className="mt-2 space-y-1 ml-4">
                    <li>• PDF.js for PDF rendering and manipulation</li>
                    <li>• Canvas API for image processing</li>
                    <li>• Web Workers for performance optimization</li>
                    <li>• File API for local file handling</li>
                  </ul>
                </div>
                
                <div>
                  <h4 className="font-medium text-foreground">No Server Communication</h4>
                  <p>The application operates entirely offline after the initial page load. No network requests are made during file processing.</p>
                </div>
                
                <div>
                  <h4 className="font-medium text-foreground">Memory Management</h4>
                  <p>Processed files are automatically cleared from browser memory when you close the application or navigate away.</p>
                </div>
              </div>
            </section>

            <section className="mb-8">
              <h3 className="text-xl font-semibold mb-4 text-foreground flex items-center">
                <Database className="w-5 h-5 mr-2" />
                Technical Implementation
              </h3>
              <div className="space-y-4 text-muted-foreground">
                <div>
                  <h4 className="font-medium text-foreground">Local Storage</h4>
                  <p>We may use browser Local Storage only for:</p>
                  <ul className="mt-2 space-y-1 ml-4">
                    <li>• Saving your theme preference (dark/light mode)</li>
                    <li>• Remembering your language selection</li>
                    <li>• Storing tool preferences (compression settings, etc.)</li>
                  </ul>
                  <p className="mt-2">This data never leaves your device and can be cleared at any time through your browser settings.</p>
                </div>
                
                <div>
                  <h4 className="font-medium text-foreground">Third-Party Services</h4>
                  <p>This application is completely self-contained and doesn't integrate with any third-party services, APIs, or external resources beyond the initial code delivery.</p>
                </div>
              </div>
            </section>

            <section className="mb-8">
              <h3 className="text-xl font-semibold mb-4 text-foreground">Your Rights</h3>
              <div className="space-y-2 text-muted-foreground">
                <p>Since we don't collect any personal data, traditional data protection rights (access, deletion, portability) don't apply. However, you have complete control over:</p>
                <ul className="space-y-1 ml-4">
                  <li>• All files you process (they remain on your device)</li>
                  <li>• Any local preferences stored in your browser</li>
                  <li>• The choice to use our services without any data sharing</li>
                </ul>
              </div>
            </section>

            <section className="mb-8">
              <h3 className="text-xl font-semibold mb-4 text-foreground">Changes to This Policy</h3>
              <p className="text-muted-foreground">
                If we ever change our privacy practices, we'll update this policy and change the "Last updated" date above. However, our core commitment to not collecting your data will never change.
              </p>
            </section>

            <section className="mb-8">
              <h3 className="text-xl font-semibold mb-4 text-foreground">Contact Us</h3>
              <p className="text-muted-foreground">
                If you have any questions about this Privacy Policy or our privacy practices, you can contact us through the Contact page.
              </p>
            </section>

            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-6 mt-8">
              <h4 className="font-semibold text-green-800 dark:text-green-200 mb-2">🔒 Privacy Guarantee</h4>
              <p className="text-green-700 dark:text-green-300 text-sm">
                We guarantee that your files and data remain private because our technology makes it impossible for us to access them. 
                This isn't just a policy – it's how our application is fundamentally designed.
              </p>
            </div>
          </div>
        </div>
      </div>
      
      <Footer />
    </div>
  );
}
