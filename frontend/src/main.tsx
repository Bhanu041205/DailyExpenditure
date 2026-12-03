import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthPage } from "./components/AuthPage";
import { Dashboard } from "./components/Dashboard";
import { ThemeProvider } from "./components/ThemeProvider";
import "./styles.css";

const queryClient=new QueryClient({defaultOptions:{queries:{staleTime:30_000,retry:1,refetchOnWindowFocus:false}}});
function App(){return <ThemeProvider><BrowserRouter><Routes><Route path="/" element={<Navigate to="/app" replace/>}/><Route path="/signin" element={<AuthPage mode="signin"/>}/><Route path="/signup" element={<AuthPage mode="signup"/>}/><Route path="/app/*" element={<Dashboard/>}/><Route path="*" element={<Navigate to="/app" replace/>}/></Routes></BrowserRouter></ThemeProvider>;}
ReactDOM.createRoot(document.getElementById("root")!).render(<React.StrictMode><QueryClientProvider client={queryClient}><App/></QueryClientProvider></React.StrictMode>);
