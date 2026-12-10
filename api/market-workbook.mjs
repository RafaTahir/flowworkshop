import handleWorkbook from '../server/generated/workbook/workbookApi.mjs';

export default function marketWorkbook(request, response) {
  return handleWorkbook(request, response);
}
