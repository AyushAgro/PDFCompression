import React from 'react';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { Scale, FileText, Shield, AlertTriangle, CheckCircle, Users } from 'lucide-react';

export default function Terms() {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="text-center py-12">
          <div className="bg-gradient-to-r from-purple-600 to-blue-600 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
            <Scale className="w-12 h-12 text-white" />
          </div>
          
          <h1 className="text-4xl font-bold text-foreground mb-4">Terms & Conditions</h1>
          <p className="text-xl text-muted-foreground mb-8">
            Simple, fair terms for using our PDF tools and services.
          </p>
          <p className="text-sm text-muted-foreground">
            Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>

        {/* Key Points */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="bg-card border border-border rounded-lg p-6 text-center">
            <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
            <h3 className="font-semibold mb-2">Free to Use</h3>
            <p className="text-sm text-muted-foreground">No payments, subscriptions, or hidden fees. All tools are completely free.</p>
          </div>
          
          <div className="bg-card border border-border rounded-lg p-6 text-center">
            <Shield className="w-12 h-12 text-blue-500 mx-auto mb-4" />
            <h3 className="font-semibold mb-2">Your Data</h3>
            <p className="text-sm text-muted-foreground">You retain all rights to your files. We don't store or access your documents.</p>
          </div>
          
          <div className="bg-card border border-border rounded-lg p-6 text-center">
            <Users className="w-12 h-12 text-purple-500 mx-auto mb-4" />
            <h3 className="font-semibold mb-2">Fair Use</h3>
            <p className="text-sm text-muted-foreground">Use our tools responsibly for legitimate personal and commercial purposes.</p>
          </div>
        </div>

        {/* Terms Content */}
        <div className="bg-card border border-border rounded-lg p-8">
          <div className="prose prose-gray dark:prose-invert max-w-none">
            <h2 className="text-2xl font-bold mb-6 text-foreground">Agreement to Terms</h2>
            
            <section className="mb-8">
              <p className="text-muted-foreground mb-4">
                By accessing and using this PDF Toolkit website and services ("Service"), you accept and agree to be bound by the terms and provision of this agreement.
              </p>
              <p className="text-muted-foreground">
                These Terms & Conditions apply to all visitors, users, and others who access or use the Service.
              </p>
            </section>

            <section className="mb-8">
              <h3 className="text-xl font-semibold mb-4 text-foreground flex items-center">
                <FileText className="w-5 h-5 mr-2" />
                Use of Service
              </h3>
              <div className="space-y-4 text-muted-foreground">
                <div>
                  <h4 className="font-medium text-foreground">Permitted Use</h4>
                  <p>You may use our Service for:</p>
                  <ul className="mt-2 space-y-1 ml-4">
                    <li>• Personal document editing and optimization</li>
                    <li>• Commercial purposes including Amazon KDP and Etsy selling</li>
                    <li>• Educational and non-profit activities</li>
                    <li>• Professional print preparation</li>
                    <li>• Any legitimate business or personal use</li>
                  </ul>
                </div>
                
                <div>
                  <h4 className="font-medium text-foreground">Prohibited Use</h4>
                  <p>You agree NOT to use our Service for:</p>
                  <ul className="mt-2 space-y-1 ml-4">
                    <li>• Any unlawful purpose or to solicit others to unlawful acts</li>
                    <li>• Violating any international, federal, provincial, or state regulations or laws</li>
                    <li>• Infringing upon or violating our intellectual property rights or others</li>
                    <li>• Processing copyrighted content without proper authorization</li>
                    <li>• Attempting to reverse engineer or exploit our technology</li>
                    <li>• Using automated tools to overwhelm our services</li>
                  </ul>
                </div>
              </div>
            </section>

            <section className="mb-8">
              <h3 className="text-xl font-semibold mb-4 text-foreground flex items-center">
                <Shield className="w-5 h-5 mr-2" />
                Data and Privacy
              </h3>
              <div className="space-y-4 text-muted-foreground">
                <div>
                  <h4 className="font-medium text-foreground">Your Content</h4>
                  <p>
                    You retain all rights, title, and interest in and to any files, documents, or content that you process using our Service. 
                    Since all processing happens locally in your browser, we never have access to your files.
                  </p>
                </div>
                
                <div>
                  <h4 className="font-medium text-foreground">No Data Collection</h4>
                  <p>
                    Our Service is designed to operate without collecting your personal data or files. All processing happens client-side, 
                    ensuring your privacy and data security.
                  </p>
                </div>
                
                <div>
                  <h4 className="font-medium text-foreground">Local Storage</h4>
                  <p>
                    We may use your browser's local storage to save preferences like theme settings and tool configurations. 
                    This data never leaves your device and can be cleared at any time.
                  </p>
                </div>
              </div>
            </section>

            <section className="mb-8">
              <h3 className="text-xl font-semibold mb-4 text-foreground flex items-center">
                <AlertTriangle className="w-5 h-5 mr-2" />
                Disclaimers and Limitations
              </h3>
              <div className="space-y-4 text-muted-foreground">
                <div>
                  <h4 className="font-medium text-foreground">Service "As Is"</h4>
                  <p>
                    Our Service is provided on an "as is" and "as available" basis. We make no representations or warranties of any kind, 
                    express or implied, as to the operation of our Service or the information, content, materials, or products included therein.
                  </p>
                </div>
                
                <div>
                  <h4 className="font-medium text-foreground">No Warranty</h4>
                  <p>
                    While we strive to provide accurate and reliable tools, we do not warrant that:
                  </p>
                  <ul className="mt-2 space-y-1 ml-4">
                    <li>• The Service will be uninterrupted or error-free</li>
                    <li>• Results will meet your specific requirements</li>
                    <li>• All processed files will be perfect for every use case</li>
                    <li>• The Service will be compatible with all browsers or devices</li>
                  </ul>
                </div>
                
                <div>
                  <h4 className="font-medium text-foreground">Limitation of Liability</h4>
                  <p>
                    In no event shall we be liable for any damages (including, without limitation, damages for loss of data or profit, 
                    or due to business interruption) arising out of the use or inability to use our Service, even if we have been 
                    notified orally or in writing of the possibility of such damage.
                  </p>
                </div>
              </div>
            </section>

            <section className="mb-8">
              <h3 className="text-xl font-semibold mb-4 text-foreground">Service Availability</h3>
              <div className="space-y-4 text-muted-foreground">
                <div>
                  <h4 className="font-medium text-foreground">Uptime</h4>
                  <p>
                    We strive to maintain high availability of our Service, but we do not guarantee uninterrupted access. 
                    The Service may be temporarily unavailable due to maintenance, updates, or technical issues.
                  </p>
                </div>
                
                <div>
                  <h4 className="font-medium text-foreground">Browser Requirements</h4>
                  <p>
                    Our Service requires a modern web browser with JavaScript enabled. We recommend using the latest version of 
                    Chrome, Firefox, Safari, or Edge for the best experience.
                  </p>
                </div>
                
                <div>
                  <h4 className="font-medium text-foreground">File Size Limitations</h4>
                  <p>
                    While we don't impose strict file size limits, very large files may cause performance issues depending on 
                    your device's capabilities and available memory.
                  </p>
                </div>
              </div>
            </section>

            <section className="mb-8">
              <h3 className="text-xl font-semibold mb-4 text-foreground">Intellectual Property</h3>
              <div className="space-y-4 text-muted-foreground">
                <div>
                  <h4 className="font-medium text-foreground">Our Rights</h4>
                  <p>
                    The Service and its original content, features, and functionality are and will remain the exclusive property 
                    of our company and its licensors. The Service is protected by copyright, trademark, and other laws.
                  </p>
                </div>
                
                <div>
                  <h4 className="font-medium text-foreground">Your Rights</h4>
                  <p>
                    You retain all rights to your original content and files. By using our Service, you do not grant us any 
                    rights to your content, as we cannot access it due to our privacy-first design.
                  </p>
                </div>
                
                <div>
                  <h4 className="font-medium text-foreground">Respect Copyright</h4>
                  <p>
                    You are responsible for ensuring you have the right to process any files you use with our Service. 
                    Do not process copyrighted content without proper authorization.
                  </p>
                </div>
              </div>
            </section>

            <section className="mb-8">
              <h3 className="text-xl font-semibold mb-4 text-foreground">Changes to Terms</h3>
              <p className="text-muted-foreground mb-4">
                We reserve the right, at our sole discretion, to modify or replace these Terms at any time. If a revision is material, 
                we will try to provide at least 30 days notice prior to any new terms taking effect.
              </p>
              <p className="text-muted-foreground">
                What constitutes a material change will be determined at our sole discretion. By continuing to access or use our 
                Service after those revisions become effective, you agree to be bound by the revised terms.
              </p>
            </section>

            <section className="mb-8">
              <h3 className="text-xl font-semibold mb-4 text-foreground">Termination</h3>
              <div className="space-y-4 text-muted-foreground">
                <p>
                  We may terminate or suspend your access immediately, without prior notice or liability, for any reason whatsoever, 
                  including without limitation if you breach the Terms.
                </p>
                <p>
                  Upon termination, your right to use the Service will cease immediately. However, since we don't store your data, 
                  termination will not affect any files or content on your device.
                </p>
              </div>
            </section>

            <section className="mb-8">
              <h3 className="text-xl font-semibold mb-4 text-foreground">Governing Law</h3>
              <p className="text-muted-foreground">
                These Terms shall be interpreted and governed by the laws of [Your Jurisdiction], without regard to its conflict 
                of law provisions. Our failure to enforce any right or provision of these Terms will not be considered a waiver of those rights.
              </p>
            </section>

            <section className="mb-8">
              <h3 className="text-xl font-semibold mb-4 text-foreground">Contact Information</h3>
              <p className="text-muted-foreground">
                If you have any questions about these Terms & Conditions, please contact us through our Contact page or at 
                <strong> legal@pdftools.example</strong>.
              </p>
            </section>

            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6 mt-8">
              <h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-2">📋 Summary</h4>
              <p className="text-blue-700 dark:text-blue-300 text-sm">
                <strong>Simple version:</strong> Use our free PDF tools responsibly for any legitimate purpose. We respect your privacy 
                and don't access your files. These terms protect both you and us while keeping the service free and accessible to everyone.
              </p>
            </div>
          </div>
        </div>
      </div>
      
      <Footer />
    </div>
  );
}
