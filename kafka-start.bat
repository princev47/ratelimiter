@echo off
pushd "C:\Users\User\Downloads\kafka_2.13-4.3.0\kafka_2.13-4.3.0"
bin\windows\kafka-server-start.bat config\server.properties
popd
