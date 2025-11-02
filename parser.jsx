import React, { useState } from 'react';
import { Upload, FileText, CreditCard, Calendar, DollarSign, AlertCircle, CheckCircle, Download } from 'lucide-react';

const CreditCardStatementParser = () => {
  const [file, setFile] = useState(null);
  const [parsing, setParsing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const ISSUERS = {
    CHASE: 'Chase',
    AMEX: 'American Express',
    CITI: 'Citibank',
    CAPITAL_ONE: 'Capital One',
    DISCOVER: 'Discover'
  };

  const extractTextFromPDF = async (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const typedArray = new Uint8Array(e.target.result);
          let text = '';
          for (let i = 0; i < typedArray.length; i++) {
            if (typedArray[i] >= 32 && typedArray[i] <= 126) {
              text += String.fromCharCode(typedArray[i]);
            } else if (typedArray[i] === 10 || typedArray[i] === 13) {
              text += '\n';
            }
          }
          resolve(text);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });
  };

  const parseChase = (text) => {
    const data = {
      issuer: ISSUERS.CHASE,
      cardLastFour: null,
      billingPeriod: null,
      paymentDueDate: null,
      totalBalance: null,
      minimumPayment: null
    };

    const cardPatterns = [
      /Account\s*Number[:\s]*(?:xxxx|x{4}|\*{4}|\.{4})\s*(\d{4})/i,
      /Account\s*ending\s*(?:in\s*)?(\d{4})/i,
      /Card\s*ending\s*(?:in\s*)?(\d{4})/i,
      /xx+(\d{4})/,
      /\*{4,}(\d{4})/
    ];
    for (const pattern of cardPatterns) {
      const match = text.match(pattern);
      if (match) {
        data.cardLastFour = match[1];
        break;
      }
    }

    const periodPatterns = [
      /Statement\s*Period[:\s]*(\d{1,2}\/\d{1,2}\/\d{2,4})\s*(?:to|-|through)\s*(\d{1,2}\/\d{1,2}\/\d{2,4})/i,
      /Billing\s*Period[:\s]*(\d{1,2}\/\d{1,2}\/\d{2,4})\s*(?:to|-|through)\s*(\d{1,2}\/\d{1,2}\/\d{2,4})/i
    ];
    for (const pattern of periodPatterns) {
      const match = text.match(pattern);
      if (match) {
        data.billingPeriod = match[1] + ' - ' + match[2];
        break;
      }
    }

    const duePatterns = [
      /Payment\s*Due\s*Date[:\s]*(\d{1,2}\/\d{1,2}\/\d{2,4})/i,
      /Due\s*Date[:\s]*(\d{1,2}\/\d{1,2}\/\d{2,4})/i
    ];
    for (const pattern of duePatterns) {
      const match = text.match(pattern);
      if (match) {
        data.paymentDueDate = match[1];
        break;
      }
    }

    const balancePatterns = [
      /New\s*Balance[:\s]*\$?\s*([\d,]+\.\d{2})/i,
      /Current\s*Balance[:\s]*\$?\s*([\d,]+\.\d{2})/i,
      /Total\s*Balance[:\s]*\$?\s*([\d,]+\.\d{2})/i
    ];
    for (const pattern of balancePatterns) {
      const match = text.match(pattern);
      if (match) {
        data.totalBalance = '$' + match[1];
        break;
      }
    }

    const minPatterns = [
      /Minimum\s*Payment\s*Due[:\s]*\$?\s*([\d,]+\.\d{2})/i,
      /Minimum\s*Due[:\s]*\$?\s*([\d,]+\.\d{2})/i
    ];
    for (const pattern of minPatterns) {
      const match = text.match(pattern);
      if (match) {
        data.minimumPayment = '$' + match[1];
        break;
      }
    }

    return data;
  };

  const parseAmex = (text) => {
    const data = {
      issuer: ISSUERS.AMEX,
      cardLastFour: null,
      billingPeriod: null,
      paymentDueDate: null,
      totalBalance: null,
      minimumPayment: null
    };

    const cardPatterns = [
      /Account\s*Number[:\s]*(?:x+|\*+|\.+)\s*(\d{5})/i,
      /ending\s*(?:in\s*)?(\d{5})/i,
      /ending\s*(?:in\s*)?(\d{4})/i
    ];
    for (const pattern of cardPatterns) {
      const match = text.match(pattern);
      if (match) {
        data.cardLastFour = match[1];
        break;
      }
    }

    const periodPatterns = [
      /Statement\s*Closing\s*Date[:\s]*(\d{1,2}\/\d{1,2}\/\d{2,4})/i,
      /Closing\s*Date[:\s]*(\d{1,2}\/\d{1,2}\/\d{2,4})/i
    ];
    for (const pattern of periodPatterns) {
      const match = text.match(pattern);
      if (match) {
        data.billingPeriod = match[1];
        break;
      }
    }

    const duePatterns = [
      /Payment\s*Due\s*Date[:\s]*(\d{1,2}\/\d{1,2}\/\d{2,4})/i,
      /Please\s*pay\s*by[:\s]*(\d{1,2}\/\d{1,2}\/\d{2,4})/i
    ];
    for (const pattern of duePatterns) {
      const match = text.match(pattern);
      if (match) {
        data.paymentDueDate = match[1];
        break;
      }
    }

    const balancePatterns = [
      /Total\s*New\s*Balance[:\s]*\$?\s*([\d,]+\.\d{2})/i,
      /New\s*Balance[:\s]*\$?\s*([\d,]+\.\d{2})/i
    ];
    for (const pattern of balancePatterns) {
      const match = text.match(pattern);
      if (match) {
        data.totalBalance = '$' + match[1];
        break;
      }
    }

    const minPatterns = [
      /Minimum\s*Payment[:\s]*\$?\s*([\d,]+\.\d{2})/i,
      /Minimum\s*Payment\s*Due[:\s]*\$?\s*([\d,]+\.\d{2})/i
    ];
    for (const pattern of minPatterns) {
      const match = text.match(pattern);
      if (match) {
        data.minimumPayment = '$' + match[1];
        break;
      }
    }

    return data;
  };

  const parseCiti = (text) => {
    const data = {
      issuer: ISSUERS.CITI,
      cardLastFour: null,
      billingPeriod: null,
      paymentDueDate: null,
      totalBalance: null,
      minimumPayment: null
    };

    const cardPatterns = [
      /Account\s*Number[:\s]*(?:xxxx|x{4}|\*{4})\s*(\d{4})/i,
      /ending\s*(?:in\s*)?(\d{4})/i
    ];
    for (const pattern of cardPatterns) {
      const match = text.match(pattern);
      if (match) {
        data.cardLastFour = match[1];
        break;
      }
    }

    const periodPatterns = [
      /Statement\s*Date[:\s]*(\d{1,2}\/\d{1,2}\/\d{2,4})/i,
      /Closing\s*Date[:\s]*(\d{1,2}\/\d{1,2}\/\d{2,4})/i
    ];
    for (const pattern of periodPatterns) {
      const match = text.match(pattern);
      if (match) {
        data.billingPeriod = match[1];
        break;
      }
    }

    const duePatterns = [
      /Payment\s*Due\s*Date[:\s]*(\d{1,2}\/\d{1,2}\/\d{2,4})/i,
      /Due\s*Date[:\s]*(\d{1,2}\/\d{1,2}\/\d{2,4})/i
    ];
    for (const pattern of duePatterns) {
      const match = text.match(pattern);
      if (match) {
        data.paymentDueDate = match[1];
        break;
      }
    }

    const balancePatterns = [
      /New\s*Balance[:\s]*\$?\s*([\d,]+\.\d{2})/i,
      /Total\s*Balance[:\s]*\$?\s*([\d,]+\.\d{2})/i
    ];
    for (const pattern of balancePatterns) {
      const match = text.match(pattern);
      if (match) {
        data.totalBalance = '$' + match[1];
        break;
      }
    }

    const minPatterns = [
      /Minimum\s*Payment\s*Due[:\s]*\$?\s*([\d,]+\.\d{2})/i,
      /Minimum\s*Due[:\s]*\$?\s*([\d,]+\.\d{2})/i
    ];
    for (const pattern of minPatterns) {
      const match = text.match(pattern);
      if (match) {
        data.minimumPayment = '$' + match[1];
        break;
      }
    }

    return data;
  };

  const parseCapitalOne = (text) => {
    const data = {
      issuer: ISSUERS.CAPITAL_ONE,
      cardLastFour: null,
      billingPeriod: null,
      paymentDueDate: null,
      totalBalance: null,
      minimumPayment: null
    };

    const cardPatterns = [
      /Account\s*Number[:\s]*(?:x+|\*+)\s*(\d{4})/i,
      /ending\s*(?:in\s*)?(\d{4})/i
    ];
    for (const pattern of cardPatterns) {
      const match = text.match(pattern);
      if (match) {
        data.cardLastFour = match[1];
        break;
      }
    }

    const periodPatterns = [
      /Statement\s*Date[:\s]*(\d{1,2}\/\d{1,2}\/\d{2,4})/i,
      /Closing\s*Date[:\s]*(\d{1,2}\/\d{1,2}\/\d{2,4})/i
    ];
    for (const pattern of periodPatterns) {
      const match = text.match(pattern);
      if (match) {
        data.billingPeriod = match[1];
        break;
      }
    }

    const duePatterns = [
      /Payment\s*Due[:\s]*(\d{1,2}\/\d{1,2}\/\d{2,4})/i,
      /Due\s*Date[:\s]*(\d{1,2}\/\d{1,2}\/\d{2,4})/i
    ];
    for (const pattern of duePatterns) {
      const match = text.match(pattern);
      if (match) {
        data.paymentDueDate = match[1];
        break;
      }
    }

    const balancePatterns = [
      /New\s*Balance[:\s]*\$?\s*([\d,]+\.\d{2})/i,
      /Total\s*Balance[:\s]*\$?\s*([\d,]+\.\d{2})/i
    ];
    for (const pattern of balancePatterns) {
      const match = text.match(pattern);
      if (match) {
        data.totalBalance = '$' + match[1];
        break;
      }
    }

    const minPatterns = [
      /Minimum\s*Payment[:\s]*\$?\s*([\d,]+\.\d{2})/i,
      /Minimum\s*Due[:\s]*\$?\s*([\d,]+\.\d{2})/i
    ];
    for (const pattern of minPatterns) {
      const match = text.match(pattern);
      if (match) {
        data.minimumPayment = '$' + match[1];
        break;
      }
    }

    return data;
  };

  const parseDiscover = (text) => {
    const data = {
      issuer: ISSUERS.DISCOVER,
      cardLastFour: null,
      billingPeriod: null,
      paymentDueDate: null,
      totalBalance: null,
      minimumPayment: null
    };

    const cardPatterns = [
      /Account\s*Number[:\s]*(?:x+|\*+)\s*(\d{4})/i,
      /ending\s*(?:in\s*)?(\d{4})/i
    ];
    for (const pattern of cardPatterns) {
      const match = text.match(pattern);
      if (match) {
        data.cardLastFour = match[1];
        break;
      }
    }

    const periodPatterns = [
      /Closing\s*Date[:\s]*(\d{1,2}\/\d{1,2}\/\d{2,4})/i,
      /Statement\s*Date[:\s]*(\d{1,2}\/\d{1,2}\/\d{2,4})/i
    ];
    for (const pattern of periodPatterns) {
      const match = text.match(pattern);
      if (match) {
        data.billingPeriod = match[1];
        break;
      }
    }

    const duePatterns = [
      /Payment\s*Due\s*Date[:\s]*(\d{1,2}\/\d{1,2}\/\d{2,4})/i,
      /Due\s*Date[:\s]*(\d{1,2}\/\d{1,2}\/\d{2,4})/i
    ];
    for (const pattern of duePatterns) {
      const match = text.match(pattern);
      if (match) {
        data.paymentDueDate = match[1];
        break;
      }
    }

    const balancePatterns = [
      /New\s*Balance[:\s]*\$?\s*([\d,]+\.\d{2})/i,
      /Total\s*Balance[:\s]*\$?\s*([\d,]+\.\d{2})/i
    ];
    for (const pattern of balancePatterns) {
      const match = text.match(pattern);
      if (match) {
        data.totalBalance = '$' + match[1];
        break;
      }
    }

    const minPatterns = [
      /Minimum\s*Payment\s*Due[:\s]*\$?\s*([\d,]+\.\d{2})/i,
      /Minimum\s*Due[:\s]*\$?\s*([\d,]+\.\d{2})/i
    ];
    for (const pattern of minPatterns) {
      const match = text.match(pattern);
      if (match) {
        data.minimumPayment = '$' + match[1];
        break;
      }
    }

    return data;
  };

  const detectIssuer = (text) => {
    const textLower = text.toLowerCase();
    
    if (textLower.includes('chase') || textLower.includes('jpmorgan') || textLower.includes('chase.com')) {
      return 'CHASE';
    }
    if (textLower.includes('american express') || textLower.includes('amex') || textLower.includes('americanexpress.com')) {
      return 'AMEX';
    }
    if (textLower.includes('citibank') || textLower.includes('citi') || textLower.includes('citi.com')) {
      return 'CITI';
    }
    if (textLower.includes('capital one') || textLower.includes('capitalone')) {
      return 'CAPITAL_ONE';
    }
    if (textLower.includes('discover') || textLower.includes('discover.com')) {
      return 'DISCOVER';
    }
    
    return null;
  };

  const parseStatement = async (text) => {
    const issuerKey = detectIssuer(text);
    
    if (!issuerKey) {
      throw new Error('Unsupported credit card issuer. Please ensure your PDF is from Chase, American Express, Citibank, Capital One, or Discover.');
    }

    let data;
    switch (issuerKey) {
      case 'CHASE':
        data = parseChase(text);
        break;
      case 'AMEX':
        data = parseAmex(text);
        break;
      case 'CITI':
        data = parseCiti(text);
        break;
      case 'CAPITAL_ONE':
        data = parseCapitalOne(text);
        break;
      case 'DISCOVER':
        data = parseDiscover(text);
        break;
      default:
        throw new Error('Unknown issuer');
    }

    return data;
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile && selectedFile.type === 'application/pdf') {
      setFile(selectedFile);
      setError(null);
      setResult(null);
    } else {
      setError('Please select a valid PDF file');
      setFile(null);
    }
  };

  const handleParse = async () => {
    if (!file) {
      setError('Please select a file first');
      return;
    }

    setParsing(true);
    setError(null);
    setResult(null);

    try {
      const text = await extractTextFromPDF(file);
      const parsedData = await parseStatement(text);
      setResult(parsedData);
    } catch (err) {
      setError(err.message || 'Failed to parse the statement.');
    } finally {
      setParsing(false);
    }
  };

  const exportToJSON = () => {
    if (!result) return;
    
    const dataStr = JSON.stringify(result, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'statement_data_' + Date.now() + '.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <CreditCard className="w-12 h-12 text-indigo-600" />
          </div>
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            Credit Card Statement Parser
          </h1>
          <p className="text-gray-600">
            Extract key data from statements across 5 major issuers
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
            <FileText className="w-5 h-5 mr-2" />
            Supported Issuers
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {Object.values(ISSUERS).map((issuer) => (
              <div key={issuer} className="bg-indigo-50 text-indigo-700 px-3 py-2 rounded-md text-sm font-medium text-center">
                {issuer}
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">
            Extracted Data Points
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-start">
              <CreditCard className="w-5 h-5 text-indigo-600 mr-2 mt-0.5" />
              <div>
                <div className="font-medium text-gray-800">Card Last 4 Digits</div>
                <div className="text-sm text-gray-600">Account identifier</div>
              </div>
            </div>
            <div className="flex items-start">
              <Calendar className="w-5 h-5 text-indigo-600 mr-2 mt-0.5" />
              <div>
                <div className="font-medium text-gray-800">Billing Period</div>
                <div className="text-sm text-gray-600">Statement cycle dates</div>
              </div>
            </div>
            <div className="flex items-start">
              <Calendar className="w-5 h-5 text-indigo-600 mr-2 mt-0.5" />
              <div>
                <div className="font-medium text-gray-800">Payment Due Date</div>
                <div className="text-sm text-gray-600">When payment is due</div>
              </div>
            </div>
            <div className="flex items-start">
              <DollarSign className="w-5 h-5 text-indigo-600 mr-2 mt-0.5" />
              <div>
                <div className="font-medium text-gray-800">Total Balance</div>
                <div className="text-sm text-gray-600">Current amount owed</div>
              </div>
            </div>
            <div className="flex items-start">
              <DollarSign className="w-5 h-5 text-indigo-600 mr-2 mt-0.5" />
              <div>
                <div className="font-medium text-gray-800">Minimum Payment</div>
                <div className="text-sm text-gray-600">Minimum amount due</div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <label className="block mb-4">
            <div className="flex items-center justify-center w-full h-32 px-4 transition bg-white border-2 border-gray-300 border-dashed rounded-lg appearance-none cursor-pointer hover:border-indigo-400 focus:outline-none">
              <div className="flex flex-col items-center space-y-2">
                <Upload className="w-8 h-8 text-gray-400" />
                <span className="font-medium text-gray-600">
                  {file ? file.name : 'Click to upload PDF statement'}
                </span>
                <span className="text-xs text-gray-500">
                  PDF files only
                </span>
              </div>
              <input type="file" className="hidden" accept=".pdf" onChange={handleFileChange} />
            </div>
          </label>

          <button
            onClick={handleParse}
            disabled={!file || parsing}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium py-3 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center"
          >
            {parsing ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                Parsing...
              </>
            ) : (
              'Parse Statement'
            )}
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 flex items-start">
            <AlertCircle className="w-5 h-5 text-red-600 mr-3 mt-0.5 flex-shrink-0" />
            <div>
              <h3 className="text-red-800 font-medium mb-1">Error</h3>
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          </div>
        )}

        {result && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-800 flex items-center">
                <CheckCircle className="w-6 h-6 text-green-600 mr-2" />
                Parsed Successfully
              </h2>
              <button onClick={exportToJSON} className="flex items-center text-indigo-600 hover:text-indigo-700 font-medium text-sm">
                <Download className="w-4 h-4 mr-1" />
                Export JSON
              </button>
            </div>

            <div className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white rounded-lg p-6 mb-6">
              <div className="text-sm font-medium mb-1">Issuer</div>
              <div className="text-2xl font-bold">{result.issuer}</div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="text-sm text-gray-600 mb-1 flex items-center">
                  <CreditCard className="w-4 h-4 mr-1" />
                  Card Last 4 Digits
                </div>
                <div className="text-lg font-semibold text-gray-800">
                  {result.cardLastFour || 'Not found'}
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <div className="text-sm text-gray-600 mb-1 flex items-center">
                  <Calendar className="w-4 h-4 mr-1" />
                  Billing Period
                </div>
                <div className="text-lg font-semibold text-gray-800">
                  {result.billingPeriod || 'Not found'}
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <div className="text-sm text-gray-600 mb-1 flex items-center">
                  <Calendar className="w-4 h-4 mr-1" />
                  Payment Due Date
                </div>
                <div className="text-lg font-semibold text-gray-800">
                  {result.paymentDueDate || 'Not found'}
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <div className="text-sm text-gray-600 mb-1 flex items-center">
                  <DollarSign className="w-4 h-4 mr-1" />
                  Total Balance
                </div>
                <div className="text-lg font-semibold text-gray-800">
                  {result.totalBalance || 'Not found'}
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <div className="text-sm text-gray-600 mb-1 flex items-center">
                  <DollarSign className="w-4 h-4 mr-1" />
                  Minimum Payment
                </div>
                <div className="text-lg font-semibold text-gray-800">
                  {result.minimumPayment || 'Not found'}
                </div>
              </div>
            </div>

            <div className="mt-6 p-4 bg-blue-50 rounded-lg">
              <div className="text-sm font-medium text-blue-800 mb-2">
                Raw JSON Data
              </div>
              <pre className="text-xs text-blue-900 overflow-x-auto">
                {JSON.stringify(result, null, 2)}
              </pre>
            </div>
          </div>
        )}

        <div className="mt-8 text-center text-sm text-gray-600">
          <p className="mb-2">
            This parser uses pattern matching to extract data from PDF statements.
          </p>
          <p>
            Supported formats may vary by statement version and issuer updates.
          </p>
        </div>
      </div>
    </div>
  );
};

export default CreditCardStatementParser;