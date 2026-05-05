"use client";

import Link from "next/link";
import { ArrowRight, Shield, TrendingUp, Users, Zap, BarChart3, Globe, Wallet, BookOpen, Layers, Target, Award, PlayCircle, CheckCircle, Cpu } from "lucide-react";
import { HeroGeometric } from "@/components/ui/shape-landing-hero";
import { motion } from "framer-motion";

const fadeInUp = {
  initial: { opacity: 0, y: 40 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-100px" },
  transition: { duration: 0.7, ease: "easeOut" as const }
};

const staggerContainer = {
  initial: { opacity: 0 },
  whileInView: { opacity: 1 },
  viewport: { once: true, margin: "-100px" },
  transition: { staggerChildren: 0.2 }
};

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-dark">
      {/* Hero Section */}
      <HeroGeometric 
        badge="NEXT-GEN TRADING PLATFORM"
        title1={
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6 mt-4 -mb-2">
            <img 
              src="/logoT1.png" 
              alt="Logo" 
              className="h-20 sm:h-28 md:h-36 object-contain" 
            />
            <span className="bg-clip-text text-transparent bg-gradient-to-b from-white to-white/80" style={{ fontFamily: "var(--font-orbitron)" }}>
              QUANTRA
            </span>
          </div>
        }
        title2="Intelligent Trading"
      >
        <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Link
            href="/auth/register"
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-neon px-8 py-3 text-lg font-semibold text-white shadow-lg transition-all hover:scale-105 hover:shadow-primary-500/25"
          >
            Get Started
            <ArrowRight className="h-5 w-5" />
          </Link>
          <Link
            href="/auth/login"
            className="inline-flex items-center gap-2 rounded-lg border border-primary-500/30 bg-dark-800/50 px-8 py-3 text-lg font-semibold text-primary-500 backdrop-blur-sm transition-all hover:border-primary-500 hover:bg-primary-500/10"
          >
            Sign In
          </Link>
        </div>
      </HeroGeometric>

      {/* Features Section */}
      <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
        <motion.div {...fadeInUp} className="text-center mb-16">
          <h2 className="text-4xl font-bold" style={{ fontFamily: "var(--font-orbitron)" }}>Why Choose QUANTRA</h2>
          <p className="mt-4 text-lg text-gray-400">Cutting-edge technology meets institutional-grade trading infrastructure</p>
        </motion.div>
        
        <motion.div 
          variants={staggerContainer}
          initial="initial"
          whileInView="whileInView"
          viewport={{ once: true, margin: "-100px" }}
          className="grid gap-8 md:grid-cols-3"
        >
          <motion.div variants={fadeInUp} className="glass rounded-2xl p-8 transition-transform hover:-translate-y-2">
            <div className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-xl bg-primary-500/10">
              <TrendingUp className="h-7 w-7 text-primary-500" />
            </div>
            <h3 className="mb-4 text-2xl font-bold">AI-Powered Trading</h3>
            <p className="text-gray-400">
              Advanced algorithms analyze market trends and execute trades with precision timing for optimal returns.
            </p>
          </motion.div>

          <motion.div variants={fadeInUp} className="glass rounded-2xl p-8 transition-transform hover:-translate-y-2">
            <div className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-xl bg-primary-500/10">
              <Shield className="h-7 w-7 text-primary-500" />
            </div>
            <h3 className="mb-4 text-2xl font-bold">Secure & Reliable</h3>
            <p className="text-gray-400">
              Bank-grade security with encrypted transactions and multi-layer protection for your assets.
            </p>
          </motion.div>

          <motion.div variants={fadeInUp} className="glass rounded-2xl p-8 transition-transform hover:-translate-y-2">
            <div className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-xl bg-primary-500/10">
              <Users className="h-7 w-7 text-primary-500" />
            </div>
            <h3 className="mb-4 text-2xl font-bold">Referral Network</h3>
            <p className="text-gray-400">
              Earn passive income through our multi-level referral system with competitive commission rates.
            </p>
          </motion.div>
        </motion.div>
      </div>

      {/* Advantages of QUANTRA Quantitative System */}
      <div className="border-y border-dark-700 bg-dark-800/30 overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
          <motion.div {...fadeInUp} className="text-center mb-16">
            <h2 className="text-4xl font-bold" style={{ fontFamily: "var(--font-orbitron)" }}>Advantages of QUANTRA Quantitative System</h2>
            <p className="mt-4 text-lg text-gray-400">Institutional-grade quantitative trading infrastructure for everyone</p>
          </motion.div>
          
          <motion.div 
            variants={staggerContainer}
            initial="initial"
            whileInView="whileInView"
            viewport={{ once: true, margin: "-100px" }}
            className="grid gap-6 md:grid-cols-4"
          >
            <motion.div variants={fadeInUp} className="glass rounded-2xl p-6 text-center hover:bg-dark-800/80 transition-colors">
              <div className="mx-auto mb-4 h-14 w-14 rounded-full bg-primary-500/20 flex items-center justify-center">
                <Cpu className="h-7 w-7 text-primary-500" />
              </div>
              <h3 className="text-lg font-bold mb-2">AI Quantitative Strategy</h3>
              <p className="text-sm text-gray-400">Machine learning models analyze terabytes of market data to identify profitable trading opportunities in real-time.</p>
            </motion.div>
            <motion.div variants={fadeInUp} className="glass rounded-2xl p-6 text-center hover:bg-dark-800/80 transition-colors">
              <div className="mx-auto mb-4 h-14 w-14 rounded-full bg-primary-500/20 flex items-center justify-center">
                <Shield className="h-7 w-7 text-primary-500" />
              </div>
              <h3 className="text-lg font-bold mb-2">Risk Management</h3>
              <p className="text-sm text-gray-400">Advanced risk controls with dynamic position sizing, stop-loss mechanisms, and portfolio diversification.</p>
            </motion.div>
            <motion.div variants={fadeInUp} className="glass rounded-2xl p-6 text-center hover:bg-dark-800/80 transition-colors">
              <div className="mx-auto mb-4 h-14 w-14 rounded-full bg-primary-500/20 flex items-center justify-center">
                <BarChart3 className="h-7 w-7 text-primary-500" />
              </div>
              <h3 className="text-lg font-bold mb-2">Real-Time Analytics</h3>
              <p className="text-sm text-gray-400">Live dashboard with comprehensive performance metrics, P&L tracking, and detailed trading reports.</p>
            </motion.div>
            <motion.div variants={fadeInUp} className="glass rounded-2xl p-6 text-center hover:bg-dark-800/80 transition-colors">
              <div className="mx-auto mb-4 h-14 w-14 rounded-full bg-primary-500/20 flex items-center justify-center">
                <Wallet className="h-7 w-7 text-primary-500" />
              </div>
              <h3 className="text-lg font-bold mb-2">Automated Payouts</h3>
              <p className="text-sm text-gray-400">Daily profit distribution with automatic reinvestment options and instant withdrawal processing.</p>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Stats Section */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8 }}
        className="border-y border-dark-700 relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-primary-500/5 blur-3xl" />
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            <div className="text-center">
              <div className="text-4xl font-bold text-primary-500"> $50M+</div>
              <div className="mt-2 text-sm text-gray-400">Total Volume Traded</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-primary-500">15K+</div>
              <div className="mt-2 text-sm text-gray-400">Active Traders</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-primary-500">2.5%</div>
              <div className="mt-2 text-sm text-gray-400">Avg Daily Returns</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-primary-500">24/7</div>
              <div className="mt-2 text-sm text-gray-400">Trading Support</div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* How It Works */}
      <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
        <motion.div {...fadeInUp} className="text-center mb-16">
          <h2 className="text-4xl font-bold" style={{ fontFamily: "var(--font-orbitron)" }}>How It Works</h2>
          <p className="mt-4 text-lg text-gray-400">Start your quantitative trading journey in three simple steps</p>
        </motion.div>
        
        <motion.div 
          variants={staggerContainer}
          initial="initial"
          whileInView="whileInView"
          viewport={{ once: true, margin: "-100px" }}
          className="grid gap-8 md:grid-cols-3"
        >
          <motion.div variants={fadeInUp} className="glass rounded-2xl p-8 text-center relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-b from-primary-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <div className="mx-auto mb-6 h-16 w-16 rounded-full bg-gradient-neon flex items-center justify-center text-white text-2xl font-bold relative z-10">
              1
            </div>
            <h3 className="text-xl font-bold mb-3 relative z-10">Create Your Account</h3>
            <p className="text-gray-400 relative z-10">Sign up and complete verification to unlock the full QUANTRA trading ecosystem.</p>
          </motion.div>
          <motion.div variants={fadeInUp} className="glass rounded-2xl p-8 text-center relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-b from-primary-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <div className="mx-auto mb-6 h-16 w-16 rounded-full bg-gradient-neon flex items-center justify-center text-white text-2xl font-bold relative z-10">
              2
            </div>
            <h3 className="text-xl font-bold mb-3 relative z-10">Fund Your Wallet</h3>
            <p className="text-gray-400 relative z-10">Deposit funds and choose from our range of investment packages tailored to your goals.</p>
          </motion.div>
          <motion.div variants={fadeInUp} className="glass rounded-2xl p-8 text-center relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-b from-primary-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <div className="mx-auto mb-6 h-16 w-16 rounded-full bg-gradient-neon flex items-center justify-center text-white text-2xl font-bold relative z-10">
              3
            </div>
            <h3 className="text-xl font-bold mb-3 relative z-10">Start Earning</h3>
            <p className="text-gray-400 relative z-10">Our AI trading bots work 24/7 to generate consistent returns on your investments.</p>
          </motion.div>
        </motion.div>
      </div>

      {/* Road to quantitative learning from scratch */}
      <div className="border-y border-dark-700 bg-dark-800/30 overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
          <motion.div {...fadeInUp} className="text-center mb-16">
            <h2 className="text-4xl font-bold" style={{ fontFamily: "var(--font-orbitron)" }}>Road to Quantitative Learning</h2>
            <p className="mt-4 text-lg text-gray-400">Master quantitative trading with our structured learning path</p>
          </motion.div>
          
          <motion.div 
            variants={staggerContainer}
            initial="initial"
            whileInView="whileInView"
            viewport={{ once: true, margin: "-100px" }}
            className="grid gap-6 md:grid-cols-4"
          >
            <motion.div variants={fadeInUp} className="glass rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-10 w-10 rounded-full bg-primary-500/20 flex items-center justify-center">
                  <BookOpen className="h-5 w-5 text-primary-500" />
                </div>
                <span className="text-sm font-bold text-primary-500">Step 1</span>
              </div>
              <h3 className="text-lg font-bold mb-2">Trading Fundamentals</h3>
              <p className="text-sm text-gray-400">Learn market structure, price action, and core trading concepts. Understand how financial markets operate and the key participants.</p>
            </motion.div>
            <motion.div variants={fadeInUp} className="glass rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-10 w-10 rounded-full bg-primary-500/20 flex items-center justify-center">
                  <BarChart3 className="h-5 w-5 text-primary-500" />
                </div>
                <span className="text-sm font-bold text-primary-500">Step 2</span>
              </div>
              <h3 className="text-lg font-bold mb-2">Technical Analysis</h3>
              <p className="text-sm text-gray-400">Master chart patterns, indicators, and quantitative analysis methods. Build a systematic approach to market analysis.</p>
            </motion.div>
            <motion.div variants={fadeInUp} className="glass rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-10 w-10 rounded-full bg-primary-500/20 flex items-center justify-center">
                  <Cpu className="h-5 w-5 text-primary-500" />
                </div>
                <span className="text-sm font-bold text-primary-500">Step 3</span>
              </div>
              <h3 className="text-lg font-bold mb-2">Algorithmic Trading</h3>
              <p className="text-sm text-gray-400">Develop and backtest trading algorithms. Learn to code automated strategies and optimize performance metrics.</p>
            </motion.div>
            <motion.div variants={fadeInUp} className="glass rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-10 w-10 rounded-full bg-primary-500/20 flex items-center justify-center">
                  <Award className="h-5 w-5 text-primary-500" />
                </div>
                <span className="text-sm font-bold text-primary-500">Step 4</span>
              </div>
              <h3 className="text-lg font-bold mb-2">Live Trading</h3>
              <p className="text-sm text-gray-400">Deploy strategies with real capital, manage risk dynamically, and scale your quantitative trading operation.</p>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9, y: 50 }}
          whileInView={{ opacity: 1, scale: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, type: "spring" }}
          className="glass rounded-3xl p-12 text-center relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-primary-500/20 via-transparent to-primary-500/20 opacity-50" />
          <h2 className="text-4xl font-bold relative z-10" style={{ fontFamily: "var(--font-orbitron)" }}>Ready to Start Your Trading Journey?</h2>
          <p className="mx-auto mt-4 max-w-2xl text-xl text-gray-400 relative z-10">
            Join thousands of successful traders who trust QUANTRA for intelligent investment solutions.
          </p>
          <Link
            href="/auth/register"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-gradient-neon px-10 py-4 text-lg font-semibold text-white shadow-lg transition-all hover:scale-105 hover:shadow-primary-500/25 relative z-10"
          >
            Create Free Account
            <ArrowRight className="h-5 w-5" />
          </Link>
        </motion.div>
      </div>

      {/* Footer */}
      <footer className="border-t border-dark-700">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="text-2xl font-bold" style={{ fontFamily: "var(--font-orbitron)" }}>QUANTRA</div>
            <p className="mt-2 text-gray-400">Precision. Profit. Power.</p>
            <p className="mt-8 text-sm text-gray-500">
              &copy; 2024 QUANTRA — Intelligent Trading Platform. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
