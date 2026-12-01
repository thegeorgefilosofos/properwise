'use client'
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΦΑΚΟΣ «ΕΠΙΤΟΚΙΟ»: ΣΤΑΘΕΡΟ Ή ΚΥΜΑΙΝΟΜΕΝΟ · «ΣΠΙΤΙ ΜΟΥ ΙΙ» ΕΝΑΝΤΙ ΚΑΝΟΝΙΚΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Τα επιτόκια αναφοράς (το χαμηλότερο σταθερό, το διάμεσο περιθώριο) βγαίνουν
// στο TabLoanCalculator από τις ίδιες τράπεζες που δείχνει η σύγκριση και
// φτάνουν εδώ έτοιμα, μαζί με την κρίση του προγράμματος (`spitiMouEstimate`).
// ═══════════════════════════════════════════════════════════════════════════
import { panelStyle } from '../../LoanShared'
import { T, fixedCols, widestOf, Stat } from '@/components/Theme'
import { fmtEur, fmtPct, type LoanType, type RateType, type MarketRates } from '../../TabLoanData'
import { SPITI_MOU } from '@/lib/loans/recommend'
import { Section, labelStyle } from './Bits'
import { DualLine, type SeriesPoint } from './charts'
import { useAppEn } from '@/lib/i18n/appEn'

export function RateLens({
  fixedRefRate, fixedRefMonthly, varShownRate, varShownMonthly, Y, LA, rateType, market, R, bankFixedMins, banksVerified,
  effRate, refVarSpread, fvChartData, spitiClosed, spitiEligible, spitiR, spitiM, monthly, totalInt, spitiSv,
  loanType, PV, isNewBuilding, isCommercial,
}: {
  fixedRefRate: number; fixedRefMonthly: number; varShownRate: number; varShownMonthly: number; Y: number; LA: number;
  rateType: RateType; market: MarketRates; R: number; bankFixedMins: number[]; banksVerified: string; effRate: number;
  refVarSpread: { pct: number; count: number }; fvChartData: SeriesPoint[]; spitiClosed: string | null;
  spitiEligible: boolean; spitiR: number; spitiM: number; monthly: number; totalInt: number; spitiSv: number;
  loanType: LoanType; PV: number; isNewBuilding: boolean; isCommercial: boolean;
}) {
  const LN = useAppEn('loan');
  return (
    <>
      <Section title={LN ? LN.fixedOrVariableRate : 'Σταθερό ή κυμαινόμενο επιτόκιο'} sub={LN ? LN.costAnalysisInReal : 'Ανάλυση κόστους σε πραγματικό χρόνο'} badge={LN ? LN.live : 'Ζωντανά'} defaultOpen>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',gap:12,marginBottom:14}}>
          {[
            {label:(LN ? LN.fixedRate : 'Σταθερό επιτόκιο'),rate:fixedRefRate,m:fixedRefMonthly,pros:[(LN ? LN.knownInstalmentNoSurprises : 'Γνωστή δόση, χωρίς εκπλήξεις'),(LN ? LN.protectionFromAEuribor : 'Προστασία από άνοδο Euribor'),(LN ? LN.idealIfEuriborIs : 'Ιδανικό αν το Euribor αναμένεται να ανέβει')],cons:[(LN ? LN.higherRateAtFirst : 'Αρχικά υψηλότερο επιτόκιο'),(LN ? LN.earlyRepaymentPenalty : 'Ποινή πρόωρης αποπληρωμής')],c:'var(--text-primary)',bg:'var(--bg-surface)',border:'var(--border-subtle)'},
            {label:(LN ? LN.variableRate : 'Κυμαινόμενο επιτόκιο'),rate:varShownRate,m:varShownMonthly,pros:[varShownMonthly<fixedRefMonthly?(LN ? LN.aLowerInstalmentThan : 'Σήμερα χαμηλότερη δόση από το σταθερό'):(LN ? LN.lowerInstalmentIfEuribor : 'Χαμηλότερη δόση αν υποχωρήσει το Euribor'),(LN ? LN.youGainIfEuribor : 'Ωφελείσαι αν πέσει το Euribor'),(LN ? LN.noEarlyRepaymentPenalty : 'Χωρίς ποινή πρόωρης αποπληρωμής')],cons:[(LN ? LN.riskOfAEuribor : 'Κίνδυνος ανόδου Euribor'),(LN ? LN.uncertainInstalment : 'Αβεβαιότητα δόσης')],c:'var(--text-primary)',bg:'var(--bg-surface)',border:'var(--border-subtle)'},
          ].map(item=>(
            <div key={item.label} style={{background:item.bg,border:`1px solid ${item.border}`,borderRadius:10,padding:14}}>
              <p style={{fontSize: 'var(--fs-base)',color:item.c,fontWeight:500,fontFamily: T.font.sans,marginBottom:12}}>{item.label}</p>
              {/* ═══ ΤΡΙΑ ΝΟΥΜΕΡΑ ΠΟΥ ΤΥΛΙΓΟΝΤΑΙ, ΟΧΙ ΤΡΙΑ ΠΟΥ ΞΕΦΕΥΓΟΥΝ ═══════════
                  Ηταν `flex` με κενό 16. Στα 320 η κάρτα δίνει 236 και τα
                  «75.280,61€» θέλουν 92 το καθένα: μετρημένο, ο τίτλος
                  «Συνολικοί τόκοι» και τα δύο ποσά έβγαιναν 6 εικονοστοιχεία
                  έξω από την κάρτα.

                  ΚΑΙ ΟΧΙ `auto-fit`: δοκιμάστηκε πρώτο και έδωσε δύο πάνω, ένα
                  κάτω, δηλαδή ακριβώς το ορφανό πλακίδιο που ο έλεγχος διάταξης
                  κυνηγά· το έπιασε στα 320, στα 360×640 και στα 360×800. Η
                  `fixedCols` κρατά τον κανόνα του έργου: τρία σε στενή οθόνη
                  γίνονται τρεις γεμάτες σειρές, όχι 2+1. */}
              {/* Η ίδια γραμμή στοιχείων με όλη την εφαρμογή: ένα μέγεθος για τα
                  τρία, από το μακρύτερο· και ετικέτα που κρατά δύο γραμμές όταν
                  η στήλη στενεύει. Ηταν γραμμένη εδώ με δικό της μέγεθος 16 και
                  δικό της letter-spacing, οπότε σε tablet τα τρία νούμερα
                  κάθονταν σε τρία ύψη. */}
              {(()=>{ const st=[[(LN ? LN.rate : 'Επιτόκιο'),fmtPct(item.rate)],[(LN ? LN.instalmentAMonth : 'Δόση τον μήνα'),fmtEur(item.m)],[(LN ? LN.totalInterest : 'Συνολικοί τόκοι'),fmtEur(item.m*Y*12-LA)]] as const
                const w=widestOf(...st.map(([,v])=>v)); return (
              <div {...fixedCols(3, 12, 'start')} style={{...fixedCols(3, 12, 'start').style, marginBottom:12}}>
                {st.map(([k,v])=>(<Stat key={k} label={k} value={v} chars={w}/>))}
              </div>) })()}
              {item.pros.map((p,i)=><div key={i} style={{display:'flex',gap:6,marginBottom: 4}}><span style={{color:'var(--text-tertiary)',flexShrink:0,fontWeight:600}}>+</span><p style={{fontSize: 'var(--fs-xs)',color:'var(--text-secondary)',lineHeight:1.4,fontFamily: T.font.sans}}>{p}</p></div>)}
              {item.cons.map((c,i)=><div key={i} style={{display:'flex',gap:6,marginBottom: 4}}><span style={{color:'var(--text-tertiary)',flexShrink:0,fontWeight:600}}>−</span><p style={{fontSize: 'var(--fs-xs)',color:'var(--text-secondary)',lineHeight:1.4,fontFamily: T.font.sans}}>{c}</p></div>)}
            </div>
          ))}
        </div>
        <div style={{padding:'10px 13px',background:'var(--bg-elevated)',border:'1px solid var(--border-subtle)',borderLeft:'3px solid var(--border-default)',borderRadius:10,marginBottom:14}}>
          <p style={{fontSize: 'var(--fs-base)',color:'var(--text-primary)',lineHeight:1.55,fontFamily: T.font.sans}}>
            {varShownMonthly<fixedRefMonthly
              ? (LN ? LN.todayTheVariableRate(fmtEur(fixedRefMonthly-varShownMonthly)) : `Σήμερα το κυμαινόμενο έχει χαμηλότερη δόση κατά ${fmtEur(fixedRefMonthly-varShownMonthly)} τον μήνα, όμως η δόση μεταβάλλεται με το Euribor.`)
              : varShownMonthly>fixedRefMonthly
              ? (LN ? LN.todayTheFixedRate(fmtEur(varShownMonthly-fixedRefMonthly)) : `Σήμερα το σταθερό έχει χαμηλότερη δόση κατά ${fmtEur(varShownMonthly-fixedRefMonthly)} τον μήνα και εξασφαλίζει σταθερότητα σε όλη τη διάρκεια.`)
              : (LN ? LN.todayBothOptionsHave : 'Σήμερα οι δύο επιλογές έχουν παρόμοια δόση· το σταθερό προσφέρει σταθερότητα, το κυμαινόμενο ευελιξία.')}
          </p>
        </div>
        {/* ΑΠΟ ΠΟΥ ΒΓΑΙΝΟΥΝ ΤΑ ΔΥΟ ΕΠΙΤΟΚΙΑ ΤΗΣ ΣΥΓΚΡΙΣΗΣ. Το περιθώριο αναφοράς
            ήταν σταθερά 1,5 χωρίς πηγή και έκρινε μόνο του ποια επιλογή «κερδίζει».
            Τώρα προκύπτει από τα ίδια επιτόκια τραπεζών που δείχνει η καρτέλα. */}
        <p style={{fontSize: 'var(--fs-xs)',color:'var(--text-tertiary)',lineHeight:1.6,marginBottom:14,fontFamily: T.font.sans}}>
          {rateType==='variable'
            ? <>{LN ? LN.theVariableRateIs : 'Το κυμαινόμενο είναι το δικό σου: Euribor 3 μηνών '}{fmtPct(market.euribor_3m)} {LN ? LN.plusAMarginOf : ' συν περιθώριο '}{fmtPct(R)}{LN ? LN.theReferenceFixedRate : '. Το σταθερό αναφοράς είναι το χαμηλότερο καταχωρημένο σταθερό επιτόκιο '}{bankFixedMins.length} {LN ? LN.banks2 : ' τραπεζών ('}{fmtPct(fixedRefRate)}{LN ? LN.confirmed2 : ', επιβεβαιωμένα '}{banksVerified}).</>
            : <>{LN ? LN.theFixedRateIs : 'Το σταθερό είναι το δικό σου ('}{fmtPct(effRate)}{LN ? LN.referenceVariableRate3 : '). Κυμαινόμενο αναφοράς: Euribor 3 μηνών '}{fmtPct(market.euribor_3m)} {LN ? LN.plus : ' συν '}<strong style={{color:'var(--text-secondary)'}}>{LN ? LN.medianMargin : 'διάμεσο περιθώριο '}{fmtPct(refVarSpread.pct)}</strong>{LN ? LN.theMedianOfThe : ': ο διάμεσος των ελάχιστων περιθωρίων '}{refVarSpread.count} {LN ? LN.banksFromTheSame : ' τραπεζών, από τα ίδια καταχωρημένα επιτόκια της σύγκρισης τραπεζών (επιβεβαιωμένα '}{banksVerified}{LN ? LN.notARoundGuess : '), όχι στρογγυλή υπόθεση. Το δικό σου περιθώριο εξαρτάται από το προφίλ σου· μπορεί να είναι υψηλότερο.'}</>}
        </p>
        <p style={{...labelStyle,marginBottom:10}}>{LN ? LN.cumulativeInterestOverThe : 'Σωρευτικοί τόκοι στη διάρκεια'}</p>
        <DualLine data={fvChartData} keyA={LN ? LN.fixed : 'Σταθερό'} keyB={LN ? LN.variable : 'Κυμαινόμενο'} fmt={fmtEur}/>
        <div style={{display:'flex',gap:16,marginTop:8}}>
          <span style={{display:'flex',alignItems:'center',gap:6,fontSize:12,color:'var(--text-secondary)',fontFamily: T.font.sans}}><span style={{width:14,height:2.4,borderRadius:3,background:'var(--accent)',display:'inline-block'}}/>{LN ? LN.fixed : 'Σταθερό'}</span>
          <span style={{display:'flex',alignItems:'center',gap:6,fontSize:12,color:'var(--text-secondary)',fontFamily: T.font.sans}}><span style={{width:14,height:0,borderTop:'2px dashed var(--text-tertiary)',display:'inline-block'}}/>{LN ? LN.variable : 'Κυμαινόμενο'}</span>
        </div>
      </Section>

      {/* Όσο το πρόγραμμα δεν δέχεται αιτήσεις, μία γραμμή: ούτε δόση ούτε
          επιτόκιο ούτε εξοικονόμηση. Αναδιπλούμενη ενότητα με κρυμμένη μέσα
          τη μόνη πρόταση θα έκρυβε ακριβώς αυτό που πρέπει να διαβαστεί. */}
      {spitiClosed ? (
        <div style={{...panelStyle,padding:'14px 16px'}}>
          <p style={{fontSize:14,color:'var(--text-primary)',fontFamily: T.font.sans,fontWeight:600}}>{LN ? LN.spitiMouIi : 'Σπίτι μου ΙΙ'}</p>
          <p style={{fontSize: 'var(--fs-note)',color:'var(--text-secondary)',marginTop: 4,lineHeight:1.5,fontFamily: T.font.sans}}>{spitiClosed}</p>
        </div>
      ) : (
      <Section title={LN ? LN.spitiMouIiAgainst : 'Σπίτι μου ΙΙ έναντι κανονικού δανείου'} sub={spitiEligible?(LN ? LN.estimatedSaving : 'Εκτίμηση εξοικονόμησης'):(LN ? LN.eligibilityCriteria : 'Κριτήρια ένταξης')}>
        {spitiEligible?(<>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',gap:12,marginBottom:14}}>
          {[
            {label:(LN ? LN.spitiMouIiEstimate : 'Σπίτι μου ΙΙ (εκτίμηση)'),rate:spitiR,m:spitiM,ti:spitiM*Y*12-LA,c:'var(--text-primary)',bg:'var(--bg-surface)',border:'var(--border-subtle)'},
            {label:(LN ? LN.regularLoan : 'Κανονικό δάνειο'),rate:effRate,m:monthly,ti:totalInt,c:'var(--text-primary)',bg:'var(--bg-surface)',border:'var(--border-subtle)'},
          ].map(item=>(
            <div key={item.label} style={{background:item.bg,border:`1px solid ${item.border}`,borderRadius:10,padding:14}}>
              <p style={{fontSize: 'var(--fs-base)',color:item.c,fontWeight:500,fontFamily: T.font.sans,marginBottom:12}}>{item.label}</p>
              {[[(LN ? LN.rate : 'Επιτόκιο'),fmtPct(item.rate)],[(LN ? LN.instalmentAMonth : 'Δόση τον μήνα'),fmtEur(item.m)],[(LN ? LN.totalInterest : 'Συνολικοί τόκοι'),fmtEur(item.ti)],[(LN ? LN.total : 'Σύνολο'),fmtEur(item.m*Y*12)]].map(([k,v])=>(
                <div key={k} style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:6}}>
                  <span style={{fontSize:12,color:'var(--text-secondary)',fontFamily: T.font.sans}}>{k}</span>
                  <span style={{fontSize:12,fontFamily: T.font.sans,fontVariantNumeric:'tabular-nums',color:item.c,fontWeight:600}}>{v}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
        <div style={{background:'var(--accent-dim)',border:'1px solid var(--border-accent)',borderRadius:10,padding:'14px 18px',textAlign:'center' as const}}>
          <p style={{fontSize: 'var(--fs-note)',color:'var(--text-secondary)',marginBottom:4,fontFamily: T.font.sans}}>{LN ? LN.estimatedTotalSaving : 'Εκτιμώμενη συνολική εξοικονόμηση'}</p>
          <p style={{fontSize:28,fontFamily: T.font.sans,fontVariantNumeric:'tabular-nums',color:'var(--accent)',fontWeight:700}}>{fmtEur(spitiSv)}</p>
          <p style={{fontSize: 'var(--fs-xs)',color:'var(--text-tertiary)',marginTop:6,fontFamily: T.font.sans}}>{fmtEur(spitiSv/Math.max(Y*12,1))} {LN ? LN.aMonthSaved : ' τον μήνα εξοικονόμηση'}</p>
        </div>
        <p style={{fontSize: 'var(--fs-xs)',color:'var(--text-tertiary)',marginTop:10,lineHeight:1.6,fontFamily: T.font.sans}}>{LN ? LN.estimateBasedOnThe : 'Εκτίμηση βάσει μέσου επιδοτούμενου επιτοκίου. '}<a href="https://greece20.gov.gr/home-loans/" target="_blank" rel="noreferrer" style={{color:'var(--accent)',textDecoration:'none',fontWeight:500}}>greece20.gov.gr</a></p>
        </>):(
        <div style={{background:'var(--bg-surface)',border:'1px solid var(--border-subtle)',borderRadius:10,padding:'16px 18px'}}>
          <p style={{fontSize: 'var(--fs-base)',color:'var(--text-secondary)',fontFamily: T.font.sans,lineHeight:1.7,marginBottom:12}}>{LN ? LN.theSpitiMouIi : 'Το πρόγραμμα «Σπίτι μου ΙΙ» αφορά αποκλειστικά την αγορά πρώτης κατοικίας. Με τα τρέχοντα στοιχεία δεν πληρούνται τα βασικά κριτήρια, οπότε δεν εμφανίζεται εκτίμηση εξοικονόμησης για να μη σου δώσουμε παραπλανητικό νούμερο.'}</p>
          <div style={{display:'flex',flexDirection:'column',gap:8}}>
            {[
              {ok:loanType==='first_home',t:(LN ? LN.purposeBuyingAFirst : 'Σκοπός: αγορά πρώτης κατοικίας')},
              {ok:PV<=SPITI_MOU.maxPropertyValue,t:(LN ? LN.propertyValueUpTo(fmtEur(SPITI_MOU.maxPropertyValue)) : `Αξία ακινήτου έως ${fmtEur(SPITI_MOU.maxPropertyValue)}`)},
              {ok:LA<=SPITI_MOU.maxAmount,t:(LN ? LN.loanAmountUpTo(fmtEur(SPITI_MOU.maxAmount)) : `Ποσό δανείου έως ${fmtEur(SPITI_MOU.maxAmount)}`)},
              {ok:Y<=SPITI_MOU.maxYears,t:(LN ? LN.termUpToYears(SPITI_MOU.maxYears) : `Διάρκεια έως ${SPITI_MOU.maxYears} έτη`)},
              {ok:!isNewBuilding,t:(LN ? LN.existingPropertyNotA : 'Υφιστάμενο ακίνητο (όχι νεόδμητο)')},
              {ok:!isCommercial,t:(LN ? LN.homeNotACommercial : 'Κατοικία (όχι επαγγελματικό ακίνητο)')},
            ].map(c=>(
              <div key={c.t} style={{display:'flex',alignItems:'center',gap:10}}>
                <span style={{width:18,height:18,borderRadius: T.radius.pill,flexShrink:0,border:`1.5px solid ${c.ok?'var(--border-accent)':'var(--border-default)'}`,background:c.ok?'var(--accent-dim)':'transparent',display:'inline-flex',alignItems:'center',justifyContent:'center',fontSize: 'var(--fs-xs)',color:c.ok?'var(--accent)':'var(--text-tertiary)',fontWeight:700}}>{c.ok?'✓':''}</span>
                <span style={{fontSize: 'var(--fs-base)',color:c.ok?'var(--text-primary)':'var(--text-tertiary)',fontFamily: T.font.sans}}>{c.t}</span>
              </div>
            ))}
          </div>
          <p style={{fontSize: 'var(--fs-xs)',color:'var(--text-tertiary)',marginTop:14,lineHeight:1.6,fontFamily: T.font.sans}}>{LN ? LN.fullCriteriaAndDocuments : 'Αναλυτικά κριτήρια και δικαιολογητικά '}<a href="https://greece20.gov.gr/home-loans/" target="_blank" rel="noreferrer" style={{color:'var(--accent)',textDecoration:'none',fontWeight:500}}>greece20.gov.gr</a></p>
        </div>
        )}
      </Section>
      )}
    </>
  );
}
