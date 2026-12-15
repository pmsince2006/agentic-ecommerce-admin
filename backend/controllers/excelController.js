const excelService = require('../services/excelService');

exports.importInventory = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload an .xlsx or .csv file' });
    }
    const actor = `${req.user.name} (${req.user.role})`;
    const result = await excelService.processInventoryImport(req.file.buffer, actor);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

exports.exportInventory = async (req, res, next) => {
  try {
    const format = req.query.format === 'csv' ? 'csv' : 'xlsx';
    const file = await excelService.buildInventoryExportBuffer(format);
    res.setHeader('Content-Type', file.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
    res.send(file.buffer);
  } catch (error) {
    next(error);
  }
};

exports.exportSales = async (req, res, next) => {
  try {
    const format = req.query.format === 'csv' ? 'csv' : 'xlsx';
    const file = await excelService.buildSalesExportBuffer(format);
    res.setHeader('Content-Type', file.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
    res.send(file.buffer);
  } catch (error) {
    next(error);
  }
};
