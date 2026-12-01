//message protocol
export type clientMessage = {type:"chat"; text:string} // client message to server

export type serverMessage =
  | { type: "chat"; from: string; text: string; timestamp: number } //server message to client 
  | { type: "system"; text: string; timestamp: number };

export const DEFAULT_PORT = 8080;
export const DEFAULT_HOST = "localhost";