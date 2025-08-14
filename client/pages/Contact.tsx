import React, { useState } from 'react';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { Mail, MessageSquare, Bug, Lightbulb, Heart, Send, CheckCircle } from 'lucide-react';

export default function Contact() {
  const [selectedType, setSelectedType] = useState<string>('general');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Simulate form submission
    setIsSubmitted(true);
    setTimeout(() => setIsSubmitted(false), 3000);
  };

  const contactTypes = [
    {
      id: 'general',
      title: 'General Question',
      icon: MessageSquare,
      description: 'General inquiries about our tools and services',
      color: 'blue'
    },
    {
      id: 'bug',
      title: 'Report Bug',
      icon: Bug,
      description: 'Found a bug or technical issue?',
      color: 'red'
    },
    {
      id: 'feature',
      title: 'Feature Request',
      icon: Lightbulb,
      description: 'Suggest new features or improvements',
      color: 'yellow'
    },
    {
      id: 'feedback',
      title: 'Feedback',
      icon: Heart,
      description: 'Share your experience or suggestions',
      color: 'green'
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="text-center py-12">
          <div className="bg-gradient-to-r from-green-600 to-blue-600 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
            <Mail className="w-12 h-12 text-white" />
          </div>
          
          <h1 className="text-4xl font-bold text-foreground mb-4">Contact Us</h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-3xl mx-auto">
            We'd love to hear from you! Whether you have questions, feedback, or need help with our PDF tools.
          </p>
        </div>

        {/* Contact Methods */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {contactTypes.map((type) => {
            const Icon = type.icon;
            const isSelected = selectedType === type.id;
            
            return (
              <button
                key={type.id}
                onClick={() => setSelectedType(type.id)}
                className={`p-6 rounded-lg border-2 transition-all text-left ${
                  isSelected 
                    ? 'border-primary bg-primary/5' 
                    : 'border-border bg-card hover:border-primary/50'
                }`}
              >
                <Icon className={`w-8 h-8 mb-3 ${
                  type.color === 'blue' ? 'text-blue-500' :
                  type.color === 'red' ? 'text-red-500' :
                  type.color === 'yellow' ? 'text-yellow-500' :
                  'text-green-500'
                }`} />
                <h3 className="font-semibold mb-2 text-foreground">{type.title}</h3>
                <p className="text-sm text-muted-foreground">{type.description}</p>
              </button>
            );
          })}
        </div>

        {/* Contact Form */}
        <div className="bg-card border border-border rounded-xl shadow-sm p-8 mb-12">
          <h2 className="text-2xl font-bold mb-6 text-foreground">Send us a Message</h2>
          
          {isSubmitted ? (
            <div className="text-center py-12">
              <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-foreground mb-2">Message Sent!</h3>
              <p className="text-muted-foreground">
                Thank you for contacting us. We'll get back to you as soon as possible.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-foreground mb-2">
                    Name *
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    required
                    className="w-full px-4 py-3 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                    placeholder="Your full name"
                  />
                </div>
                
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-foreground mb-2">
                    Email *
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    required
                    className="w-full px-4 py-3 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                    placeholder="your@email.com"
                  />
                </div>
              </div>
              
              <div>
                <label htmlFor="subject" className="block text-sm font-medium text-foreground mb-2">
                  Subject *
                </label>
                <input
                  type="text"
                  id="subject"
                  name="subject"
                  required
                  className="w-full px-4 py-3 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                  placeholder={
                    selectedType === 'bug' ? 'Bug: Describe the issue briefly' :
                    selectedType === 'feature' ? 'Feature Request: New feature idea' :
                    selectedType === 'feedback' ? 'Feedback: Your experience with our tools' :
                    'Your message subject'
                  }
                />
              </div>
              
              <div>
                <label htmlFor="message" className="block text-sm font-medium text-foreground mb-2">
                  Message *
                </label>
                <textarea
                  id="message"
                  name="message"
                  rows={6}
                  required
                  className="w-full px-4 py-3 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
                  placeholder={
                    selectedType === 'bug' ? 
                      'Please describe the bug in detail:\n\n1. What were you trying to do?\n2. What happened instead?\n3. What browser are you using?\n4. Any error messages you saw?' :
                    selectedType === 'feature' ? 
                      'Describe the feature you\'d like to see:\n\n1. What problem would it solve?\n2. How would you like it to work?\n3. Any specific requirements?' :
                    selectedType === 'feedback' ? 
                      'We\'d love to hear your thoughts:\n\n1. What do you like about our tools?\n2. What could be improved?\n3. Any suggestions?' :
                      'Tell us how we can help you...'
                  }
                />
              </div>
              
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <h4 className="font-medium text-blue-800 dark:text-blue-200 mb-2">📧 Alternative Contact Methods</h4>
                <p className="text-blue-700 dark:text-blue-300 text-sm">
                  You can also reach us directly at <strong>support@pdftools.example</strong> or through our 
                  GitHub repository for technical issues and feature requests.
                </p>
              </div>
              
              <button
                type="submit"
                className="w-full bg-primary text-primary-foreground px-6 py-3 rounded-lg font-medium hover:bg-primary/90 transition-colors flex items-center justify-center space-x-2"
              >
                <Send className="w-5 h-5" />
                <span>Send Message</span>
              </button>
            </form>
          )}
        </div>

        {/* FAQ Section */}
        <div className="bg-card border border-border rounded-xl shadow-sm p-8 mb-12">
          <h2 className="text-2xl font-bold mb-6 text-foreground">Frequently Asked Questions</h2>
          
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-2 text-foreground">Are my files really private?</h3>
              <p className="text-muted-foreground">
                Yes! All processing happens entirely in your browser. Your files never leave your device, 
                and we can't see or access them. Check our Privacy Policy for complete details.
              </p>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-2 text-foreground">Is this service really free?</h3>
              <p className="text-muted-foreground">
                Absolutely! There are no hidden fees, subscriptions, or limits. We believe professional 
                PDF tools should be accessible to everyone.
              </p>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-2 text-foreground">What file formats do you support?</h3>
              <p className="text-muted-foreground">
                We support PDF files for editing and merging. For compression and conversion, we also 
                support JPEG, PNG, TIFF, and WEBP image formats.
              </p>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-2 text-foreground">My browser crashed with a large file. What can I do?</h3>
              <p className="text-muted-foreground">
                Very large files (over 100MB) might cause performance issues. Try closing other browser 
                tabs, or use our batch processing feature to handle large documents in smaller chunks.
              </p>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-2 text-foreground">Do you plan to add more features?</h3>
              <p className="text-muted-foreground">
                Yes! We're constantly improving based on user feedback. Check our About page for 
                upcoming features, or contact us with your suggestions.
              </p>
            </div>
          </div>
        </div>

        {/* Response Time */}
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-6 text-center">
          <h3 className="font-semibold text-green-800 dark:text-green-200 mb-2">⚡ Quick Response</h3>
          <p className="text-green-700 dark:text-green-300">
            We typically respond to messages within 24-48 hours. For urgent technical issues, 
            please mention "URGENT" in your subject line.
          </p>
        </div>
      </div>
      
      <Footer />
    </div>
  );
}
