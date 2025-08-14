import React, { useState } from 'react';
import {
  FileCheck,
  Edit3,
  Archive,
  BarChart3,
  Image,
  Merge,
  Sun,
  Moon,
  Menu,
  X,
  ChevronDown,
  Globe,
  Info,
  Mail,
  Shield,
  Scale,
  Home
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTheme } from '@/contexts/ThemeContext.tsx';
import { useLanguage } from '@/contexts/LanguageContext.tsx';
import { cn } from '@/lib/utils';

interface NavigationProps {
  onSelectTool?: (tool: string) => void;
}

export function Navigation({ onSelectTool }: NavigationProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const { language, setLanguage, t, availableLanguages } = useLanguage();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isToolsDropdownOpen, setIsToolsDropdownOpen] = useState(false);
  const [isLanguageDropdownOpen, setIsLanguageDropdownOpen] = useState(false);

  const tools = [
    { id: 'dpi-analyzer', label: t.dpiAnalyzer, icon: BarChart3, path: '/dpi-analyzer' },
    { id: 'edit-pdf', label: t.editPdf, icon: Edit3, action: () => onSelectTool?.('edit') },
    { id: 'compress-pdf', label: t.compressPdf, icon: Archive, action: () => onSelectTool?.('compress') },
    { id: 'merge-pdf', label: t.mergePdf, icon: Merge, action: () => onSelectTool?.('merge') },
    { id: 'pdf-to-image', label: t.pdfToImage, icon: Image, action: () => onSelectTool?.('convert') },
  ];

  const navigationItems = [
    { id: 'home', label: 'Home', icon: Home, path: '/' },
    { id: 'about', label: 'About', icon: Info, path: '/about' },
    { id: 'contact', label: 'Contact', icon: Mail, path: '/contact' },
  ];

  const handleToolClick = (tool: any) => {
    if (tool.path) {
      navigate(tool.path);
    } else if (tool.action) {
      tool.action();
    }
    setIsMobileMenuOpen(false);
    setIsToolsDropdownOpen(false);
  };

  const handleLanguageChange = (newLanguage: any) => {
    setLanguage(newLanguage);
    setIsLanguageDropdownOpen(false);
    setIsMobileMenuOpen(false);
  };

  const getCurrentLanguageName = () => {
    return availableLanguages.find(lang => lang.code === language)?.name || 'EN';
  };

  return (
    <nav className="bg-background border-b border-border shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center space-x-3 cursor-pointer"  onClick={() => navigate('/')}>
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-500 dark:to-purple-500 p-2 rounded-lg">
              <FileCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">{t.title}</h1>
              <p className="text-sm text-muted-foreground hidden sm:block">Professional document optimization tool</p>
            </div>
          </div>



          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-6">
            {/* Navigation Items */}
            {navigationItems.map((item) => (
              <button
                key={item.id}
                onClick={() => navigate(item.path)}
                className={cn(
                  "flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                  location.pathname === item.path
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground hover:bg-accent hover:text-accent-foreground"
                )}
              >
                <item.icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            ))}

            {/* Tools Dropdown */}
            {/* <div className="relative">
              <button
                onClick={() => setIsToolsDropdownOpen(!isToolsDropdownOpen)}
                className={cn(
                  "flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                  "text-foreground hover:bg-accent hover:text-accent-foreground",
                  isToolsDropdownOpen && "bg-accent text-accent-foreground"
                )}
              >
                <span>{t.tools}</span>
                <ChevronDown className={cn(
                  "w-4 h-4 transition-transform",
                  isToolsDropdownOpen && "rotate-180"
                )} />
              </button>

              {isToolsDropdownOpen && (
                <div className="absolute top-full left-0 mt-1 w-48 bg-popover border border-border rounded-md shadow-lg z-50">
                  <div className="py-1">
                    {tools.map((tool) => {
                      const Icon = tool.icon;
                      return (
                        <button
                          key={tool.id}
                          onClick={() => handleToolClick(tool)}
                          className="w-full flex items-center space-x-3 px-4 py-2 text-sm text-popover-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                        >
                          <Icon className="w-4 h-4" />
                          <span>{tool.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div> */}

            {/* Direct Navigation Items */}
            {/* <button
              onClick={() => navigate('/dpi-analyzer')}
              className={cn(
                "px-3 py-2 rounded-md text-sm font-medium transition-colors",
                location.pathname === '/dpi-analyzer'
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              {t.dpiAnalyzer}
            </button> */}

            {/* Language Selector */}
            {/* <div className="relative">
              <button
                onClick={() => setIsLanguageDropdownOpen(!isLanguageDropdownOpen)}
                className={cn(
                  "flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                  "text-foreground hover:bg-accent hover:text-accent-foreground",
                  isLanguageDropdownOpen && "bg-accent text-accent-foreground"
                )}
              >
                <Globe className="w-4 h-4" />
                <span>{getCurrentLanguageName()}</span>
                <ChevronDown className={cn(
                  "w-3 h-3 transition-transform",
                  isLanguageDropdownOpen && "rotate-180"
                )} />
              </button>

              {isLanguageDropdownOpen && (
                <div className="absolute top-full right-0 mt-1 w-40 bg-popover border border-border rounded-md shadow-lg z-50">
                  <div className="py-1 max-h-60 overflow-y-auto">
                    {availableLanguages.map((lang) => (
                      <button
                        key={lang.code}
                        onClick={() => handleLanguageChange(lang.code)}
                        className={cn(
                          "w-full text-left px-4 py-2 text-sm transition-colors",
                          language === lang.code
                            ? "bg-accent text-accent-foreground"
                            : "text-popover-foreground hover:bg-accent hover:text-accent-foreground"
                        )}
                      >
                        {lang.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div> */}

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-md text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            >
              {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </button>
          </div>

          {/* Mobile menu button */}
          {/* <div className="md:hidden flex items-center space-x-2">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-md text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            >
              {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </button>

            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-md text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div> */}
        </div>

        {/* Mobile Navigation Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-border">
            <div className="px-2 pt-2 pb-3 space-y-1">
              {/* Navigation Items */}
              {navigationItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    navigate(item.path);
                    setIsMobileMenuOpen(false);
                  }}
                  className={cn(
                    "w-full flex items-center space-x-3 px-3 py-2 rounded-md text-base font-medium transition-colors",
                    location.pathname === item.path
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground hover:bg-accent hover:text-accent-foreground"
                  )}
                >
                  <item.icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </button>
              ))}

              {/* Divider */}
              <div className="border-t border-border my-2"></div>

              {/* Tools */}
              <div className="text-xs font-semibold text-muted-foreground px-3 py-2 uppercase tracking-wider">
                Tools
              </div>
              {tools.map((tool) => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.id}
                    onClick={() => handleToolClick(tool)}
                    className="w-full flex items-center space-x-3 px-3 py-2 rounded-md text-base font-medium text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                  >
                    <Icon className="w-5 h-5" />
                    <span>{tool.label}</span>
                  </button>
                );
              })}

              {/* Mobile Language Selector */}
              <div className="space-y-1">
                <button
                  onClick={() => setIsLanguageDropdownOpen(!isLanguageDropdownOpen)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-md text-base font-medium text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <Globe className="w-5 h-5" />
                    <span>{t.language} ({getCurrentLanguageName()})</span>
                  </div>
                  <ChevronDown className={cn(
                    "w-4 h-4 transition-transform",
                    isLanguageDropdownOpen && "rotate-180"
                  )} />
                </button>
                {isLanguageDropdownOpen && (
                  <div className="pl-8 space-y-1">
                    {availableLanguages.map((lang) => (
                      <button
                        key={lang.code}
                        onClick={() => handleLanguageChange(lang.code)}
                        className={cn(
                          "w-full text-left px-3 py-2 rounded-md text-sm transition-colors",
                          language === lang.code
                            ? "bg-accent text-accent-foreground"
                            : "text-foreground hover:bg-accent hover:text-accent-foreground"
                        )}
                      >
                        {lang.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Click outside to close dropdowns */}
      {(isToolsDropdownOpen || isMobileMenuOpen || isLanguageDropdownOpen) && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => {
            setIsToolsDropdownOpen(false);
            setIsMobileMenuOpen(false);
            setIsLanguageDropdownOpen(false);
          }}
        />
      )}
    </nav>
  );
}
