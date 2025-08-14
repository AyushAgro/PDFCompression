#!/bin/bash

echo "🚀 Starting deployment to Hostinger..."

# Build the application
echo "📦 Building application..."
npm run build

if [ $? -ne 0 ]; then
    echo "❌ Build failed!"
    exit 1
fi

echo "✅ Build completed successfully!"

# Check if dist/spa directory exists
if [ ! -d "dist/spa" ]; then
    echo "❌ dist/spa directory not found!"
    exit 1
fi

# Create deployment package
echo "📁 Creating deployment package..."
mkdir -p deployment
cp -r dist/spa/* deployment/

echo "✅ Deployment package created in 'deployment' folder"
echo ""
echo "📋 Next steps:"
echo "1. Upload all contents from 'deployment' folder to your Hostinger public_html"
echo "2. Make sure .htaccess file is uploaded"
echo "3. Configure your domain 'editablefile.com' in Hostinger"
echo "4. Enable SSL certificate"
echo "5. Test your site at https://editablefile.com"
echo ""
echo "📁 Files to upload:"
ls -la deployment/

echo ""
echo "🎉 Ready for deployment!"
