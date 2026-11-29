import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

class GlobalErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error("Uncaught error:", error, errorInfo);
    }

    handleReload = () => {
        window.location.reload();
    };

    handleGoHome = () => {
        window.location.href = '/';
    };

    render() {
        if (this.state.hasError) {
            return (
                <div className="fixed inset-0 z-[9999] bg-black flex items-center justify-center p-6 font-sans">
                    {/* Background Effects */}
                    <div className="absolute inset-0 overflow-hidden pointer-events-none">
                        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-red-900/10 rounded-full blur-[120px]" />
                        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-900/10 rounded-full blur-[120px]" />
                    </div>

                    <div className="relative max-w-lg w-full bg-zinc-900/50 backdrop-blur-xl border border-white/10 p-8 rounded-2xl shadow-2xl text-center">
                        <div className="w-20 h-20 bg-red-500/10 border border-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                            <AlertTriangle size={40} className="text-red-500" />
                        </div>

                        <h1 className="font-cinzel text-3xl font-bold text-white mb-4 tracking-wider">
                            Something Went Wrong
                        </h1>
                        
                        <p className="text-zinc-400 mb-8 leading-relaxed">
                            An unexpected error occurred. This is usually caused by a temporary connection glitch or a component failure. 
                            We've been notified and are looking into it.
                        </p>

                        <div className="flex flex-col sm:flex-row gap-4">
                            <button
                                onClick={this.handleReload}
                                className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-cinzel tracking-widest uppercase text-xs py-4 px-6 rounded-lg transition-all duration-300 transform hover:scale-[1.02] active:scale-95 shadow-lg shadow-blue-900/20"
                            >
                                <RefreshCw size={16} />
                                Reload App
                            </button>
                            
                            <button
                                onClick={this.handleGoHome}
                                className="flex-1 flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-cinzel tracking-widest uppercase text-xs py-4 px-6 rounded-lg transition-all duration-300"
                            >
                                <Home size={16} />
                                Back to Home
                            </button>
                        </div>

                        <div className="mt-8 pt-6 border-t border-white/5">
                            <p className="text-[10px] font-mono text-zinc-600 uppercase tracking-[0.2em]">
                                Error Reference: {this.state.error?.name || 'Unknown Runtime Error'}
                            </p>
                        </div>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default GlobalErrorBoundary;
