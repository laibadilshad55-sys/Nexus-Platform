const User = require('../models/User');

// Calculate match score between entrepreneur and investor
const calculateMatchScore = (entrepreneur, investor) => {
  let score = 0;
  let reasons = [];
  let details = {};
  
  // 1. Industry Match (40 points)
  const entrepreneurIndustry = entrepreneur.profile?.industry || '';
  const investorInterests = investor.profile?.preferences?.industry || [];
  
  if (entrepreneurIndustry && investorInterests.includes(entrepreneurIndustry)) {
    score += 40;
    reasons.push(`✓ Industry match: ${entrepreneurIndustry}`);
    details.industryMatch = true;
  } else if (investorInterests.length > 0) {
    reasons.push(`💡 Interested in: ${investorInterests.join(', ')}`);
    details.suggestedIndustries = investorInterests;
  } else {
    reasons.push(`⚠️ No specific industry preferences`);
  }
  
  // 2. Investment Range Match (30 points)
  const fundingNeeded = entrepreneur.profile?.fundingNeeded || 0;
  const minInvestment = investor.profile?.preferences?.minInvestment || 0;
  const maxInvestment = investor.profile?.preferences?.maxInvestment || 10000000;
  
  if (fundingNeeded >= minInvestment && fundingNeeded <= maxInvestment) {
    score += 30;
    reasons.push(`✓ Investment range match: $${fundingNeeded.toLocaleString()}`);
    details.investmentMatch = true;
  } else if (minInvestment > 0) {
    reasons.push(`💰 Investment range: $${minInvestment.toLocaleString()} - $${maxInvestment.toLocaleString()}`);
    details.suggestedRange = { min: minInvestment, max: maxInvestment };
  }
  
  // 3. Stage Match (20 points)
  const entrepreneurStage = entrepreneur.profile?.stage || '';
  const investorStages = investor.profile?.preferences?.stage || [];
  
  if (entrepreneurStage && investorStages.includes(entrepreneurStage)) {
    score += 20;
    reasons.push(`✓ Stage match: ${entrepreneurStage}`);
    details.stageMatch = true;
  } else if (investorStages.length > 0) {
    reasons.push(`📈 Interested in: ${investorStages.join(', ')}`);
    details.suggestedStages = investorStages;
  }
  
  // 4. Location Match (10 points)
  const entrepreneurLocation = entrepreneur.profile?.location || '';
  const investorLocation = investor.profile?.location || '';
  
  if (entrepreneurLocation && investorLocation && entrepreneurLocation === investorLocation) {
    score += 10;
    reasons.push(`✓ Location match: ${entrepreneurLocation}`);
    details.locationMatch = true;
  } else if (entrepreneurLocation && investorLocation) {
    reasons.push(`📍 Location: ${entrepreneurLocation} vs ${investorLocation}`);
  }
  
  return { 
    score, 
    totalScore: Math.min(score, 100),
    matchPercentage: Math.round((score / 100) * 100),
    reasons, 
    details 
  };
};

// Get AI recommendations for entrepreneur
const getRecommendationsForEntrepreneur = async (entrepreneurId, limit = 10) => {
  const entrepreneur = await User.findById(entrepreneurId);
  const investors = await User.find({ 
    role: 'investor',
    _id: { $ne: entrepreneurId }
  });
  
  const recommendations = [];
  for (const investor of investors) {
    const { score, matchPercentage, reasons, details, totalScore } = calculateMatchScore(entrepreneur, investor);
    if (score > 0 || true) { // Show all, but sort by score
      recommendations.push({
        user: {
          _id: investor._id,
          name: investor.name,
          email: investor.email,
          role: investor.role,
          profile: investor.profile
        },
        matchScore: score,
        matchPercentage: matchPercentage,
        reasons: reasons,
        details: details
      });
    }
  }
  
  // Sort by score (highest first)
  recommendations.sort((a, b) => b.matchScore - a.matchScore);
  
  return recommendations.slice(0, limit);
};

// Get AI recommendations for investor
const getRecommendationsForInvestor = async (investorId, limit = 10) => {
  const investor = await User.findById(investorId);
  const entrepreneurs = await User.find({ 
    role: 'entrepreneur',
    _id: { $ne: investorId }
  });
  
  const recommendations = [];
  for (const entrepreneur of entrepreneurs) {
    const { score, matchPercentage, reasons, details, totalScore } = calculateMatchScore(entrepreneur, investor);
    if (score > 0 || true) {
      recommendations.push({
        user: {
          _id: entrepreneur._id,
          name: entrepreneur.name,
          email: entrepreneur.email,
          role: entrepreneur.role,
          profile: entrepreneur.profile
        },
        matchScore: score,
        matchPercentage: matchPercentage,
        reasons: reasons,
        details: details
      });
    }
  }
  
  recommendations.sort((a, b) => b.matchScore - a.matchScore);
  return recommendations.slice(0, limit);
};

// Get match score between two users
const getMatchScoreBetweenUsers = async (userId1, userId2) => {
  const user1 = await User.findById(userId1);
  const user2 = await User.findById(userId2);
  
  if (user1.role === 'entrepreneur' && user2.role === 'investor') {
    return calculateMatchScore(user1, user2);
  } else if (user1.role === 'investor' && user2.role === 'entrepreneur') {
    return calculateMatchScore(user2, user1);
  } else {
    return { score: 0, matchPercentage: 0, reasons: ['Same role users cannot match'], details: {} };
  }
};

module.exports = { 
  calculateMatchScore, 
  getRecommendationsForEntrepreneur, 
  getRecommendationsForInvestor,
  getMatchScoreBetweenUsers
};