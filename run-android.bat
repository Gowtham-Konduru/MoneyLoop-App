@echo off
SET "JAVA_HOME=C:\Program Files\Android\Android Studio\jbr"
SET "PATH=%JAVA_HOME%\bin;%PATH%"
SET "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
SET "PATH=%ANDROID_HOME%\platform-tools;%ANDROID_HOME%\emulator;%ANDROID_HOME%\tools;%PATH%"
echo Using JAVA_HOME: %JAVA_HOME%
java -version
npx cap run android %*
